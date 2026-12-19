/** Application layer: loyalty points earned on paid orders and redeemed as single-use Shopify discount codes. */
import 'server-only';

import { randomBytes } from 'node:crypto';
import { desc, eq, sql } from 'drizzle-orm';

import { db, schema } from '../db/client';
import { HttpError } from '../http';
import { getSettings } from '../settings';
import { admin, assertNoUserErrors } from '../shopify/client';

export async function pointsBalance(customerId: string): Promise<number> {
  const [row] = await db()
    .select({
      total: sql<number>`coalesce(sum(${schema.loyaltyLedger.points}), 0)::int`,
    })
    .from(schema.loyaltyLedger)
    .where(eq(schema.loyaltyLedger.customerId, customerId));
  return row?.total ?? 0;
}

export async function pointsHistory(
  customerId: string,
): Promise<
  { points: number; reason: string; reference: string; at: string }[]
> {
  const rows = await db()
    .select()
    .from(schema.loyaltyLedger)
    .where(eq(schema.loyaltyLedger.customerId, customerId))
    .orderBy(desc(schema.loyaltyLedger.createdAt))
    .limit(100);
  return rows.map((row) => ({
    points: row.points,
    reason: row.reason,
    reference: row.reference,
    at: row.createdAt.toISOString(),
  }));
}

/** Awards points once per order, on the amount paid before tax and shipping. */
export async function awardForOrder(
  customerId: string,
  orderId: string,
  subtotalPaise: number,
): Promise<number> {
  const { loyalty } = await getSettings();
  const points = Math.floor(
    (subtotalPaise / 10_000) * loyalty.pointsPerHundredRupees,
  );
  if (points <= 0) return 0;
  await db()
    .insert(schema.loyaltyLedger)
    .values({ customerId, points, reason: 'order', reference: orderId })
    .onConflictDoNothing();
  return points;
}

/** Takes points back when an order is refunded or cancelled. */
export async function reverseForOrder(
  customerId: string,
  orderId: string,
): Promise<void> {
  const [earned] = await db()
    .select()
    .from(schema.loyaltyLedger)
    .where(
      sql`${schema.loyaltyLedger.reason} = 'order' and ${schema.loyaltyLedger.reference} = ${orderId}`,
    );
  if (!earned) return;
  await db()
    .insert(schema.loyaltyLedger)
    .values({
      customerId,
      points: -earned.points,
      reason: 'order_reversed',
      reference: orderId,
    })
    .onConflictDoNothing();
}

/** Spends points on a one-time fixed-amount code limited to this customer. */
export async function redeem(
  customerId: string,
  points: number,
): Promise<{ code: string; valuePaise: number }> {
  const { loyalty } = await getSettings();
  if (!Number.isInteger(points) || points < loyalty.minRedeemPoints)
    throw new HttpError(
      400,
      `Redeem at least ${loyalty.minRedeemPoints} points`,
    );
  if ((await pointsBalance(customerId)) < points)
    throw new HttpError(400, 'Not enough points');
  const code = `ARAAHA-${randomBytes(4).toString('hex').toUpperCase()}`;
  const valuePaise = points * loyalty.paisePerPoint;
  // The ledger row goes in first, so a failed Shopify call can be reversed and never double-spends.
  await db()
    .insert(schema.loyaltyLedger)
    .values({ customerId, points: -points, reason: 'redeem', reference: code });
  try {
    const result = await admin<{
      discountCodeBasicCreate: {
        userErrors: { field: string[]; message: string }[];
      };
    }>(
      `mutation Redeem($discount: DiscountCodeBasicInput!) {
        discountCodeBasicCreate(basicCodeDiscount: $discount) { userErrors { field message } }
      }`,
      {
        discount: {
          title: `Loyalty ${code}`,
          code,
          startsAt: new Date().toISOString(),
          usageLimit: 1,
          appliesOncePerCustomer: true,
          context: { customers: { add: [customerId] } },
          customerGets: {
            value: {
              discountAmount: {
                amount: (valuePaise / 100).toFixed(2),
                appliesOnEachItem: false,
              },
            },
            items: { all: true },
          },
        },
      },
    );
    assertNoUserErrors(
      result.discountCodeBasicCreate.userErrors,
      'Create loyalty code',
    );
  } catch (error) {
    await db()
      .insert(schema.loyaltyLedger)
      .values({ customerId, points, reason: 'redeem_failed', reference: code });
    throw error;
  }
  return { code, valuePaise };
}
