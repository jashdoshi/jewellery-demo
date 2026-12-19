/** Application layer: what happens when Shopify reports an order event. Every step is safe to run twice. */
import 'server-only';

import { eq } from 'drizzle-orm';

import { db, schema } from '../db/client';
import { isConfigured } from '../env';
import { awardForOrder, reverseForOrder } from '../customers/loyalty';
import { getRateBoard } from '../rates/service';
import { getSettings } from '../settings';
import { CART_ATTRIBUTES } from '../shopify/cart';
import {
  addOrderTags,
  getOrder,
  setOrderMetafield,
  subscribeCustomerEmail,
} from '../shopify/orders';
import { alertOwnerOfOrder, sendStage } from './messages';

/** Tag the owner adds in Shopify admin to send the "being made" message. */
export const IN_MAKING_TAG = 'in-making';

type Payload = Record<string, unknown>;

/** orders/create: keep the rate it sold at, mark the cart bought, send the confirmation and alert the owner. */
export async function onOrderCreated(payload: Payload): Promise<void> {
  const order = await getOrder(String(payload.id));
  const [board, settings] = await Promise.all([getRateBoard(), getSettings()]);
  const snapshot = {
    capturedAt: new Date().toISOString(),
    rates: board.effective,
    sources: Object.fromEntries(
      Object.entries(board.lastGood).map(([key, row]) => [key, row?.source]),
    ),
    overrides: Object.keys(board.overrides),
    settings: {
      markupBps: settings.markupBps,
      gstBps: settings.gstBps,
      defaultMaking: settings.defaultMaking,
    },
  };
  await db()
    .insert(schema.orderRateSnapshots)
    .values({ shopifyOrderId: order.id, orderName: order.name, snapshot })
    .onConflictDoNothing();
  await setOrderMetafield(order.id, 'rate_snapshot', snapshot);

  const token =
    typeof payload.cart_token === 'string' ? payload.cart_token : null;
  if (token)
    await db()
      .update(schema.carts)
      .set({ completedAt: new Date() })
      .where(eq(schema.carts.cartToken, token));

  if (
    order.attributes[CART_ATTRIBUTES.marketingConsent] === 'yes' &&
    order.customerId
  )
    await subscribeCustomerEmail(order.customerId).catch(() => undefined);

  await sendStage(order, 'confirmed');
  if (isConfigured('OWNER_EMAIL', 'RESEND_API_KEY'))
    await alertOwnerOfOrder(order);
}

/** orders/paid: award loyalty points on the subtotal. */
export async function onOrderPaid(payload: Payload): Promise<void> {
  const order = await getOrder(String(payload.id));
  if (order.customerId)
    await awardForOrder(order.customerId, order.id, order.subtotalPaise);
}

/** orders/updated: the owner tagging an order `in-making` sends the second message. */
export async function onOrderUpdated(payload: Payload): Promise<void> {
  const tags = String(payload.tags ?? '')
    .split(',')
    .map((tag) => tag.trim().toLowerCase());
  if (!tags.includes(IN_MAKING_TAG)) return;
  const order = await getOrder(String(payload.id));
  const days = Number(order.attributes['Delivery days']) || undefined;
  await sendStage(order, 'in_making', { days });
}

/** orders/cancelled and refunds/create: take back the points. */
export async function onOrderReversed(orderId: string): Promise<void> {
  const order = await getOrder(orderId);
  if (order.customerId) await reverseForOrder(order.customerId, order.id);
}

/** fulfillments/create and fulfillments/update: shipped, then delivered when the courier reports it. */
export async function onFulfilment(payload: Payload): Promise<void> {
  const order = await getOrder(String(payload.order_id));
  const trackingUrl =
    (payload.tracking_url as string | null) ??
    (payload.tracking_urls as string[] | undefined)?.[0];
  if (payload.shipment_status === 'delivered') {
    await sendStage(order, 'delivered');
    await addOrderTags(order.id, ['delivered']);
    return;
  }
  await sendStage(order, 'shipped', { trackingUrl: trackingUrl ?? undefined });
}
