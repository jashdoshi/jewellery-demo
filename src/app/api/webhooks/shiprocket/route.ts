/** Route: Shiprocket tracking updates. Set the same token as SHIPROCKET_WEBHOOK_TOKEN in Shiprocket → Settings → Webhooks. */
import { requireEnv } from '@/server/env';
import { HttpError, json, route, safeEqual } from '@/server/http';
import { sendStage } from '@/server/orders/messages';
import { recordTracking } from '@/server/shipping/shiprocket';
import { addOrderTags, getOrder } from '@/server/shopify/orders';

export const POST = route(async (request: Request) => {
  if (
    !safeEqual(
      request.headers.get('x-api-key') ?? '',
      requireEnv('SHIPROCKET_WEBHOOK_TOKEN'),
    )
  )
    throw new HttpError(401, 'Unauthorized');
  const result = await recordTracking(
    (await request.json()) as { awb?: string; current_status?: string },
  );
  if (result?.delivered) {
    const order = await getOrder(result.orderId);
    await sendStage(order, 'delivered');
    await addOrderTags(order.id, ['delivered']);
  }
  return json({ ok: true });
});
