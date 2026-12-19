/**
 * Infrastructure: WhatsApp template messages through Meta's Cloud API.
 * Each template must be created and approved in WhatsApp Manager first, with body variables in this order.
 */
import 'server-only';

import { optionalEnv, requireEnv } from '../env';

/** Template names and the body variables each one expects, in order. Rename to match WhatsApp Manager. */
export const WHATSAPP_TEMPLATES = {
  order_confirmed: {
    name: 'order_confirmed',
    variables: ['name', 'order', 'total'],
  },
  order_in_making: {
    name: 'order_in_making',
    variables: ['name', 'order', 'days'],
  },
  order_shipped: {
    name: 'order_shipped',
    variables: ['name', 'order', 'tracking_url'],
  },
  order_delivered: { name: 'order_delivered', variables: ['name', 'order'] },
  cart_reminder: { name: 'cart_reminder', variables: ['name', 'cart_url'] },
  otp: { name: 'login_otp', variables: ['code'] },
  part_payment: {
    name: 'part_payment_link',
    variables: ['name', 'order', 'amount', 'link'],
  },
} as const;

export type WhatsAppTemplate = keyof typeof WHATSAPP_TEMPLATES;

/** Normalises Indian numbers to 91XXXXXXXXXX; leaves other international numbers alone. */
export function normalisePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (/^0[6-9]\d{9}$/.test(digits)) return `91${digits.slice(1)}`;
  if (/^\d{11,15}$/.test(digits)) return digits;
  return null;
}

export async function sendWhatsApp(
  phone: string,
  template: WhatsAppTemplate,
  values: Readonly<Record<string, string>>,
): Promise<{ id: string }> {
  const to = normalisePhone(phone);
  if (!to) throw new Error(`Not a phone number: ${phone}`);
  const spec = WHATSAPP_TEMPLATES[template];
  const parameters = spec.variables.map((name) => ({
    type: 'text',
    text: values[name] ?? '',
  }));
  const components: unknown[] = [{ type: 'body', parameters }];
  // Authentication templates also need the code on their copy button.
  if (template === 'otp')
    components.push({
      type: 'button',
      sub_type: 'url',
      index: '0',
      parameters: [parameters[0]],
    });
  const version = optionalEnv('WHATSAPP_API_VERSION') ?? 'v23.0';
  const response = await fetch(
    `https://graph.facebook.com/${version}/${requireEnv('WHATSAPP_PHONE_NUMBER_ID')}/messages`,
    {
      method: 'POST',
      headers: {
        authorization: `Bearer ${requireEnv('WHATSAPP_ACCESS_TOKEN')}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: spec.name,
          language: { code: optionalEnv('WHATSAPP_TEMPLATE_LANGUAGE') ?? 'en' },
          components,
        },
      }),
    },
  );
  if (!response.ok)
    throw new Error(`WhatsApp ${response.status}: ${await response.text()}`);
  const body = (await response.json()) as { messages?: { id: string }[] };
  return { id: body.messages?.[0]?.id ?? '' };
}

/** A wa.me chat link; needs no backend. */
export function whatsappChatLink(
  text: string,
  phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '',
): string {
  return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}
