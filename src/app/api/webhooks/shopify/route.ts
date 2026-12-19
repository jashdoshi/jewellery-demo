/**
 * Route: one endpoint for every Shopify webhook. Subscribe it in the app for:
 * orders/create, orders/paid, orders/updated, orders/cancelled, refunds/create,
 * fulfillments/create, fulfillments/update, products/create, products/update, products/delete.
 */
import { revalidateTag } from 'next/cache';

import { claimEvent } from '@/server/db/events';
import { json, route } from '@/server/http';
import {
  onFulfilment,
  onOrderCreated,
  onOrderPaid,
  onOrderReversed,
  onOrderUpdated,
} from '@/server/orders/handlers';
import { verifyShopifyWebhook } from '@/server/shopify/webhooks';

export const POST = route(async (request: Request) => {
  const { topic, id, payload } = await verifyShopifyWebhook(request);
  if (topic.startsWith('products/')) {
    revalidateTag('products', 'max');
    if (typeof payload.handle === 'string')
      revalidateTag(`product:${payload.handle}`, 'max');
    return json({ ok: true });
  }
  // orders/updated fires on every edit, so it is deduplicated per stage inside the message log instead.
  if (topic !== 'orders/updated' && id && !(await claimEvent(`shopify:${id}`)))
    return json({ ok: true, duplicate: true });
  switch (topic) {
    case 'orders/create':
      await onOrderCreated(payload);
      break;
    case 'orders/paid':
      await onOrderPaid(payload);
      break;
    case 'orders/updated':
      await onOrderUpdated(payload);
      break;
    case 'orders/cancelled':
      await onOrderReversed(String(payload.id));
      break;
    case 'refunds/create':
      await onOrderReversed(String(payload.order_id));
      break;
    case 'fulfillments/create':
    case 'fulfillments/update':
      await onFulfilment(payload);
      break;
    default:
      break;
  }
  return json({ ok: true });
});
