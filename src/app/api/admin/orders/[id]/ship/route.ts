/** Route: books the order with Shiprocket, assigns an AWB and marks it shipped in Shopify. */
import { z } from 'zod';

import { requireAdmin } from '@/server/admin-auth';
import { json, route } from '@/server/http';
import { bookShipment } from '@/server/shipping/shiprocket';

const box = z
  .object({
    lengthCm: z.number().positive(),
    breadthCm: z.number().positive(),
    heightCm: z.number().positive(),
    weightKg: z.number().positive(),
  })
  .optional();

export const POST = route(
  async (
    request: Request,
    context: RouteContext<'/api/admin/orders/[id]/ship'>,
  ) => {
    await requireAdmin();
    const input = box.parse(await request.json().catch(() => undefined));
    return json(await bookShipment((await context.params).id, input));
  },
);
