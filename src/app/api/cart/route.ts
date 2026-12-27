/**
 * Route: the bag. GET reads it (including the count for the header), POST adds, PATCH changes quantities, DELETE removes.
 * Shopify holds the bag when it is connected; until then a demo bag in server memory does (see cart-gateway.ts).
 */
import { z } from 'zod';

import { cartGateway } from '@/server/cart-gateway';
import { HttpError, json, readJson, route } from '@/server/http';
import { readCartId, writeCartId } from '@/server/session';

const EMPTY = {
  id: null,
  count: 0,
  lines: [],
  subtotalPaise: 0,
  totalPaise: 0,
  attributes: {},
};

async function existingCartId(): Promise<string> {
  const id = await readCartId();
  if (!id) throw new HttpError(404, 'No bag yet');
  return id;
}

export const GET = route(async () => {
  const id = await readCartId();
  const cart = id ? await cartGateway().get(id) : null;
  return json(cart ?? EMPTY);
});

const addSchema = z.object({
  lines: z
    .array(
      z.object({
        variantId: z.string().startsWith('gid://shopify/ProductVariant/'),
        quantity: z.number().int().min(1).max(10),
        attributes: z
          .record(z.string().max(60), z.string().max(500))
          .optional(),
      }),
    )
    .min(1)
    .max(20),
});

export const POST = route(async (request: Request) => {
  const { lines } = addSchema.parse(await readJson(request));
  const id = await readCartId();
  const bags = cartGateway();
  // A bag that has expired, been completed or (for the demo bag) lost to a restart is replaced with a new one.
  const current = id ? await bags.get(id) : null;
  const cart = current
    ? await bags.add(current.id, lines)
    : await bags.create(lines);
  if (cart.id !== id) await writeCartId(cart.id);
  return json(cart);
});

const updateSchema = z.object({
  lines: z
    .array(
      z.object({ id: z.string(), quantity: z.number().int().min(0).max(10) }),
    )
    .min(1),
});

export const PATCH = route(async (request: Request) => {
  const { lines } = updateSchema.parse(await readJson(request));
  return json(await cartGateway().update(await existingCartId(), lines));
});

const removeSchema = z.object({ lineIds: z.array(z.string()).min(1) });

export const DELETE = route(async (request: Request) => {
  const { lineIds } = removeSchema.parse(await readJson(request));
  return json(await cartGateway().remove(await existingCartId(), lineIds));
});
