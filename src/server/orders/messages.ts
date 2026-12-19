/** Application layer: the four customer messages (confirmed, in making, shipped, delivered), each on WhatsApp and email, plus the owner alert. */
import 'server-only';

import { formatPrice } from '@/features/product/pricing';

import { isConfigured, siteUrl } from '../env';
import { layout, ownerEmail, sendEmail } from '../notify/email';
import { sendOnce } from '../notify/log';
import { sendWhatsApp } from '../notify/whatsapp';
import type { WhatsAppTemplate } from '../notify/whatsapp';
import type { Order } from '../shopify/orders';

export type OrderStage = 'confirmed' | 'in_making' | 'shipped' | 'delivered';

const COPY: Record<
  OrderStage,
  {
    template: WhatsAppTemplate;
    subject: (o: Order) => string;
    lines: (o: Order, extra: StageExtra) => string[];
  }
> = {
  confirmed: {
    template: 'order_confirmed',
    subject: (order) => `Your Araaha order ${order.name} is confirmed`,
    lines: (order) => [
      `Thank you. We have your order ${order.name} for ${formatPrice(order.totalPaise)}.`,
      'We will write again when your piece is being made and when it ships.',
    ],
  },
  in_making: {
    template: 'order_in_making',
    subject: (order) => `Your piece for ${order.name} is being made`,
    lines: (order, extra) => [
      `Our karigars have started on order ${order.name}.`,
      extra.days
        ? `It should be ready to ship in about ${extra.days} working days.`
        : 'We will tell you the moment it ships.',
    ],
  },
  shipped: {
    template: 'order_shipped',
    subject: (order) => `Order ${order.name} has shipped`,
    lines: (order, extra) => [
      `Your order ${order.name} is on its way, fully insured.`,
      extra.trackingUrl ? `Track it here: ${extra.trackingUrl}` : '',
    ],
  },
  delivered: {
    template: 'order_delivered',
    subject: (order) => `Order ${order.name} has been delivered`,
    lines: (order) => [
      `Order ${order.name} has been delivered. We hope you love it.`,
      'Reply to this email if anything is not right.',
    ],
  },
};

export interface StageExtra {
  readonly trackingUrl?: string;
  readonly days?: number;
}

/** Sends one stage on both channels. Each channel is sent at most once per order and stage. */
export async function sendStage(
  order: Order,
  stage: OrderStage,
  extra: StageExtra = {},
): Promise<Record<string, string>> {
  const copy = COPY[stage];
  const firstName = order.customerName.split(' ')[0] || 'there';
  const results: Record<string, string> = {};
  if (order.email && isConfigured('RESEND_API_KEY')) {
    results.email = await sendOnce(
      `${order.id}:${stage}:email`,
      { orderId: order.id, channel: 'email', kind: stage },
      () =>
        sendEmail({
          to: order.email!,
          subject: copy.subject(order),
          html: layout(
            `Hello ${firstName}`,
            copy.lines(order, extra).filter(Boolean),
          ),
        }),
    );
  }
  if (order.phone && isConfigured('WHATSAPP_ACCESS_TOKEN')) {
    results.whatsapp = await sendOnce(
      `${order.id}:${stage}:whatsapp`,
      { orderId: order.id, channel: 'whatsapp', kind: stage },
      () =>
        sendWhatsApp(order.phone!, copy.template, {
          name: firstName,
          order: order.name,
          total: formatPrice(order.totalPaise),
          tracking_url: extra.trackingUrl ?? `${siteUrl()}/account`,
          days: String(extra.days ?? ''),
        }),
    );
  }
  return results;
}

export async function alertOwnerOfOrder(order: Order): Promise<void> {
  await sendOnce(
    `${order.id}:owner_alert`,
    { orderId: order.id, channel: 'email', kind: 'owner_alert' },
    () =>
      sendEmail({
        to: ownerEmail(),
        subject: `New order ${order.name} · ${formatPrice(order.totalPaise)}`,
        html: layout(
          `New order ${order.name}`,
          order.lines.map(
            (line) =>
              `${line.quantity} × ${line.title}${line.variantTitle ? ` (${line.variantTitle})` : ''}: ${formatPrice(line.totalPaise)}`,
          ),
          [
            ['Customer', order.customerName],
            ['Email', order.email ?? ''],
            ['Phone', order.phone ?? ''],
            ['Total', formatPrice(order.totalPaise)],
            [
              'Ship to',
              order.shippingAddress
                ? `${order.shippingAddress.city} ${order.shippingAddress.zip}`
                : '',
            ],
            ...(Object.entries(order.attributes).filter(
              ([key]) => key !== 'PAN',
            ) as [string, string][]),
          ],
        ),
      }),
  );
}
