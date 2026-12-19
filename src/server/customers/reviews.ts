/**
 * Infrastructure: product reviews through Judge.me. New reviews arrive unpublished; the owner approves
 * each one in Judge.me (Settings → Review publishing → manual), and only published reviews are returned.
 */
import 'server-only';

import { requireEnv } from '../env';
import { numericId } from '../shopify/client';

const BASE = 'https://judge.me/api/v1';

export interface Review {
  readonly id: number;
  readonly rating: number;
  readonly title: string | null;
  readonly body: string;
  readonly author: string;
  readonly createdAt: string;
  readonly verified: boolean;
}

function auth(): URLSearchParams {
  return new URLSearchParams({
    shop_domain: requireEnv('SHOPIFY_STORE_DOMAIN'),
    api_token: requireEnv('JUDGEME_PRIVATE_TOKEN'),
  });
}

/** Published reviews for one product. Judge.me identifies products by their numeric Shopify id. */
export async function productReviews(
  productGid: string,
): Promise<{ reviews: Review[]; average: number; count: number }> {
  const params = auth();
  params.set('external_id', numericId(productGid));
  const product = await fetch(`${BASE}/products/-1?${params}`, {
    next: { revalidate: 600, tags: ['reviews'] },
  });
  if (!product.ok) return { reviews: [], average: 0, count: 0 };
  const judgeProduct = ((await product.json()) as { product: { id: number } })
    .product;
  const list = auth();
  list.set('product_id', String(judgeProduct.id));
  list.set('per_page', '50');
  const response = await fetch(`${BASE}/reviews?${list}`, {
    next: { revalidate: 600, tags: ['reviews'] },
  });
  if (!response.ok) throw new Error(`Judge.me ${response.status}`);
  const body = (await response.json()) as {
    reviews: {
      id: number;
      rating: number;
      title: string | null;
      body: string;
      reviewer: { name: string };
      created_at: string;
      verified: string;
      published: boolean;
      hidden: boolean;
    }[];
  };
  const reviews = body.reviews
    .filter((review) => review.published && !review.hidden)
    .map((review) => ({
      id: review.id,
      rating: review.rating,
      title: review.title,
      body: review.body,
      author: review.reviewer.name,
      createdAt: review.created_at,
      verified: review.verified === 'buyer',
    }));
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;
  return {
    reviews,
    average: Math.round(average * 10) / 10,
    count: reviews.length,
  };
}

/** Submits a review for approval. It stays hidden until the owner publishes it. */
export async function submitReview(input: {
  productGid: string;
  name: string;
  email: string;
  rating: number;
  title?: string;
  body: string;
}): Promise<void> {
  const response = await fetch(`${BASE}/reviews`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      shop_domain: requireEnv('SHOPIFY_STORE_DOMAIN'),
      platform: 'shopify',
      id: Number(numericId(input.productGid)),
      name: input.name,
      email: input.email,
      rating: input.rating,
      title: input.title,
      body: input.body,
    }),
  });
  if (!response.ok)
    throw new Error(`Judge.me ${response.status}: ${await response.text()}`);
}
