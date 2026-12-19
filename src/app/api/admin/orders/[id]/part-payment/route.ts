/** Route: creates a Razorpay payment link for part of an order and sends it on WhatsApp too. */
import { z } from 'zod';

import { requireAdmin } from '@/server/admin-auth';
import { isConfigured } from '@/server/env';
import { json, readJson, route } from '@/server/http';
import { sendWhatsApp } from '@/server/notify/whatsapp';
import { createPartPaymentLink } from '@/server/payments/razorpay';
import { getOrder } from '@/server/shopify/orders';

export const POST = route(
  async (
    request: Request,
    context: RouteContext<'/api/admin/orders/[id]/part-payment'>,
  ) => {
    await requireAdmin();
    const { id } = await context.params;
    const { amountRupees } = z
      .object({ amountRupees: z.number().positive() })
      .parse(await readJson(request));
    const amountPaise = Math.round(amountRupees * 100);
    const link = await createPartPaymentLink(id, amountPaise);
    const order = await getOrder(id);
    if (order.phone && isConfigured('WHATSAPP_ACCESS_TOKEN'))
      await sendWhatsApp(order.phone, 'part_payment', {
        name: order.customerName.split(' ')[0] ?? '',
        order: order.name,
        amount: `₹${amountRupees.toLocaleString('en-IN')}`,
        link: link.shortUrl,
      }).catch(() => undefined);
    return json(link);
  },
);
