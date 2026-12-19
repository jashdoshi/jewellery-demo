/**
 * Infrastructure: Razorpay payment links for part payments.
 * Full payments go through Shopify checkout with the Razorpay app (UPI, cards, net banking, wallets, EMI),
 * which is installed and configured in Shopify admin and needs no code here.
 */
import 'server-only';

import { createHmac } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';

import { db, schema } from '../db/client';
import { requireEnv, siteUrl } from '../env';
import { HttpError, safeEqual } from '../http';
import {
  addOrderTags,
  getOrder,
  markOrderPaid,
  setOrderMetafield,
} from '../shopify/orders';

function authHeader(): string {
  return `Basic ${Buffer.from(`${requireEnv('RAZORPAY_KEY_ID')}:${requireEnv('RAZORPAY_KEY_SECRET')}`).toString('base64')}`;
}

/** Creates a payment link for part of an order's outstanding balance. */
export async function createPartPaymentLink(
  orderId: string,
  amountPaise: number,
): Promise<{ linkId: string; shortUrl: string }> {
  const order = await getOrder(orderId);
  const [{ count, paid }] = await db()
    .select({
      count: sql<number>`count(*)::int`,
      paid: sql<number>`coalesce(sum(case when ${schema.partPayments.status} = 'paid' then ${schema.partPayments.amountPaise} end), 0)::bigint`,
    })
    .from(schema.partPayments)
    .where(eq(schema.partPayments.shopifyOrderId, order.id));
  const remaining = order.outstandingPaise - Number(paid);
  if (amountPaise <= 0 || amountPaise > remaining)
    throw new HttpError(
      400,
      `Amount must be between ₹1 and the remaining ₹${(remaining / 100).toFixed(2)}`,
    );
  const response = await fetch('https://api.razorpay.com/v1/payment_links', {
    method: 'POST',
    headers: {
      authorization: authHeader(),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      accept_partial: false,
      description: `Araaha order ${order.name}, part payment ${count + 1}`,
      reference_id: `${order.name.replace('#', '')}-${count + 1}`,
      customer: {
        name: order.customerName,
        email: order.email ?? undefined,
        contact: order.phone ?? undefined,
      },
      notify: { sms: true, email: true },
      reminder_enable: true,
      notes: { shopify_order_id: order.id },
      callback_url: `${siteUrl()}/`,
      callback_method: 'get',
    }),
  });
  if (!response.ok)
    throw new Error(`Razorpay ${response.status}: ${await response.text()}`);
  const link = (await response.json()) as { id: string; short_url: string };
  await db().insert(schema.partPayments).values({
    linkId: link.id,
    shopifyOrderId: order.id,
    amountPaise,
    shortUrl: link.short_url,
    status: 'created',
  });
  return { linkId: link.id, shortUrl: link.short_url };
}

export function verifyRazorpaySignature(body: string, signature: string): void {
  const expected = createHmac('sha256', requireEnv('RAZORPAY_WEBHOOK_SECRET'))
    .update(body)
    .digest('hex');
  if (!safeEqual(expected, signature))
    throw new HttpError(401, 'Invalid Razorpay signature');
}

/** payment_link.paid: records the part payment on the order and marks it paid once nothing is outstanding. */
export async function onPaymentLinkPaid(entity: {
  id: string;
  amount_paid: number;
}): Promise<void> {
  const [row] = await db()
    .select()
    .from(schema.partPayments)
    .where(eq(schema.partPayments.linkId, entity.id));
  if (!row || row.status === 'paid') return;
  await db()
    .update(schema.partPayments)
    .set({ status: 'paid', paidAt: new Date() })
    .where(eq(schema.partPayments.linkId, entity.id));
  const paid = await db()
    .select()
    .from(schema.partPayments)
    .where(eq(schema.partPayments.shopifyOrderId, row.shopifyOrderId));
  const order = await getOrder(row.shopifyOrderId);
  await setOrderMetafield(
    order.id,
    'part_payments',
    paid.map((payment) => ({
      link: payment.linkId,
      amountPaise: payment.amountPaise,
      status: payment.status,
      paidAt: payment.paidAt?.toISOString() ?? null,
    })),
  );
  const paidPaise = paid
    .filter((payment) => payment.status === 'paid')
    .reduce((sum, payment) => sum + payment.amountPaise, 0);
  await addOrderTags(order.id, ['part-paid']);
  // Razorpay settles outside Shopify, so the order is only marked paid when the links cover the whole balance.
  if (paidPaise >= order.outstandingPaise) await markOrderPaid(order.id);
}
