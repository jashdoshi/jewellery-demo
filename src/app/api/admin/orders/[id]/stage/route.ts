/** Route: sends a stage message by hand (e.g. "in making" without tagging the order in Shopify). */
import { z } from 'zod';

import { requireAdmin } from '@/server/admin-auth';
import { json, readJson, route } from '@/server/http';
import { sendStage } from '@/server/orders/messages';
import { getOrder } from '@/server/shopify/orders';

export const POST = route(
  async (
    request: Request,
    context: RouteContext<'/api/admin/orders/[id]/stage'>,
  ) => {
    await requireAdmin();
    const input = z
      .object({
        stage: z.enum(['confirmed', 'in_making', 'shipped', 'delivered']),
        days: z.number().int().positive().optional(),
        trackingUrl: z.url().optional(),
      })
      .parse(await readJson(request));
    const order = await getOrder((await context.params).id);
    return json(
      await sendStage(order, input.stage, {
        days: input.days,
        trackingUrl: input.trackingUrl,
      }),
    );
  },
);
