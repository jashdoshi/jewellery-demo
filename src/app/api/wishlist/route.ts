/** Route: the wishlist, for signed-in customers and anonymous visitors alike. */
import { z } from 'zod';

import { currentCustomer } from '@/server/customers/account';
import {
  addToWishlist,
  listWishlist,
  removeFromWishlist,
} from '@/server/customers/wishlist';
import { json, readJson, route } from '@/server/http';
import { visitorId } from '@/server/session';

async function owner(): Promise<string> {
  const customer = await currentCustomer().catch(() => null);
  return customer?.customerId ?? visitorId();
}

const body = z.object({ handle: z.string().min(1).max(200) });

export const GET = route(async () =>
  json({ handles: await listWishlist(await owner()) }),
);

export const POST = route(async (request: Request) => {
  const { handle } = body.parse(await readJson(request));
  const key = await owner();
  await addToWishlist(key, handle);
  return json({ handles: await listWishlist(key) });
});

export const DELETE = route(async (request: Request) => {
  const { handle } = body.parse(await readJson(request));
  const key = await owner();
  await removeFromWishlist(key, handle);
  return json({ handles: await listWishlist(key) });
});
