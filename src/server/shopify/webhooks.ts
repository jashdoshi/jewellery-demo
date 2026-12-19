/** Infrastructure: verifies that a webhook really came from Shopify before anything acts on it. */
import 'server-only';

import { createHmac } from 'node:crypto';

import { requireEnv } from '../env';
import { HttpError, safeEqual } from '../http';

export interface VerifiedWebhook {
  readonly topic: string;
  readonly id: string;
  readonly payload: Record<string, unknown>;
}

export function signShopifyBody(body: string, secret: string): string {
  return createHmac('sha256', secret).update(body, 'utf8').digest('base64');
}

export async function verifyShopifyWebhook(
  request: Request,
): Promise<VerifiedWebhook> {
  const body = await request.text();
  const signature = request.headers.get('x-shopify-hmac-sha256') ?? '';
  if (
    !safeEqual(
      signShopifyBody(body, requireEnv('SHOPIFY_WEBHOOK_SECRET')),
      signature,
    )
  )
    throw new HttpError(401, 'Invalid webhook signature');
  return {
    topic: request.headers.get('x-shopify-topic') ?? '',
    id:
      request.headers.get('x-shopify-webhook-id') ??
      request.headers.get('x-shopify-event-id') ??
      '',
    payload: JSON.parse(body) as Record<string, unknown>,
  };
}
