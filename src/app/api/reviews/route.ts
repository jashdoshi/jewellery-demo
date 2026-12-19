/** Route: published reviews for a product (?product=gid), and new reviews that wait for the owner's approval. */
import { z } from 'zod';

import { productReviews, submitReview } from '@/server/customers/reviews';
import { HttpError, json, readJson, route } from '@/server/http';

const productId = z.string().startsWith('gid://shopify/Product/');

export const GET = route(async (request: Request) => {
  const product = productId.parse(
    new URL(request.url).searchParams.get('product'),
  );
  return json(await productReviews(product));
});

const review = z.object({
  product: productId,
  name: z.string().trim().min(1).max(80),
  email: z.email(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().min(10).max(3_000),
  website: z.string().max(0).optional(),
});

export const POST = route(async (request: Request) => {
  const input = review.parse(await readJson(request));
  if (input.website) throw new HttpError(400, 'Invalid request');
  await submitReview({
    productGid: input.product,
    name: input.name,
    email: input.email,
    rating: input.rating,
    title: input.title,
    body: input.body,
  });
  return json({ ok: true, status: 'pending_approval' });
});
