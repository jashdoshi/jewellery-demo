/** Data layer: wishlists keyed by the Shopify customer, or by an anonymous visitor id until they sign in. */
import 'server-only';

import { and, desc, eq } from 'drizzle-orm';

import { db, schema } from '../db/client';

export async function listWishlist(ownerKey: string): Promise<string[]> {
  const rows = await db()
    .select({ handle: schema.wishlists.productHandle })
    .from(schema.wishlists)
    .where(eq(schema.wishlists.ownerKey, ownerKey))
    .orderBy(desc(schema.wishlists.createdAt));
  return rows.map((row) => row.handle);
}

export async function addToWishlist(
  ownerKey: string,
  productHandle: string,
): Promise<void> {
  await db()
    .insert(schema.wishlists)
    .values({ ownerKey, productHandle })
    .onConflictDoNothing();
}

export async function removeFromWishlist(
  ownerKey: string,
  productHandle: string,
): Promise<void> {
  await db()
    .delete(schema.wishlists)
    .where(
      and(
        eq(schema.wishlists.ownerKey, ownerKey),
        eq(schema.wishlists.productHandle, productHandle),
      ),
    );
}

/** Moves a visitor's saved pieces onto their account when they sign in. */
export async function mergeWishlist(
  fromKey: string,
  toKey: string,
): Promise<void> {
  if (fromKey === toKey) return;
  for (const handle of await listWishlist(fromKey))
    await addToWishlist(toKey, handle);
  await db()
    .delete(schema.wishlists)
    .where(eq(schema.wishlists.ownerKey, fromKey));
}
