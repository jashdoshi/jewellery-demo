/** Application layer: remembers carts with a contact and consent, and sends one reminder per channel. */
import 'server-only';

import { and, eq, gt, isNull, lt } from 'drizzle-orm';

import { formatPrice } from '@/features/product/pricing';

import { db, schema } from './db/client';
import { isConfigured } from './env';
import { layout, sendEmail } from './notify/email';
import { sendWhatsApp } from './notify/whatsapp';
import { cartToken } from './shopify/cart';
import type { Cart } from './shopify/cart';

const REMIND_AFTER_MS = 3 * 3_600_000;
const GIVE_UP_AFTER_MS = 7 * 86_400_000;

export async function trackCart(
  cart: Cart,
  contact: {
    email?: string | null;
    phone?: string | null;
    marketingConsent?: boolean;
  },
): Promise<void> {
  const values = {
    email: contact.email ?? cart.email,
    phone: contact.phone ?? cart.phone,
    checkoutUrl: cart.checkoutUrl,
    totalPaise: cart.totalPaise,
    updatedAt: new Date(),
    ...(contact.marketingConsent !== undefined
      ? { marketingConsent: contact.marketingConsent }
      : {}),
  };
  await db()
    .insert(schema.carts)
    .values({ cartId: cart.id, cartToken: cartToken(cart.id), ...values })
    .onConflictDoUpdate({ target: schema.carts.cartId, set: values });
}

/** Sends reminders only to people who ticked the marketing box, once by email and once on WhatsApp. */
export async function sendCartReminders(): Promise<{
  email: number;
  whatsapp: number;
}> {
  const now = Date.now();
  const due = await db()
    .select()
    .from(schema.carts)
    .where(
      and(
        eq(schema.carts.marketingConsent, true),
        isNull(schema.carts.completedAt),
        lt(schema.carts.updatedAt, new Date(now - REMIND_AFTER_MS)),
        gt(schema.carts.updatedAt, new Date(now - GIVE_UP_AFTER_MS)),
        gt(schema.carts.totalPaise, 0),
      ),
    );
  let email = 0;
  let whatsapp = 0;
  for (const cart of due) {
    if (cart.email && !cart.emailRemindedAt && isConfigured('RESEND_API_KEY')) {
      // Marked first, so a slow send never produces a second reminder.
      await db()
        .update(schema.carts)
        .set({ emailRemindedAt: new Date() })
        .where(eq(schema.carts.cartId, cart.cartId));
      await sendEmail({
        to: cart.email,
        subject: 'Your Araaha bag is waiting',
        html: layout('You left something in your bag', [
          `Your bag (${formatPrice(cart.totalPaise)}) is saved. Gold prices move daily, so the price may change when you return.`,
          cart.checkoutUrl ?? '',
        ]),
      }).then(
        () => (email += 1),
        () => undefined,
      );
    }
    if (
      cart.phone &&
      !cart.whatsappRemindedAt &&
      isConfigured('WHATSAPP_ACCESS_TOKEN')
    ) {
      await db()
        .update(schema.carts)
        .set({ whatsappRemindedAt: new Date() })
        .where(eq(schema.carts.cartId, cart.cartId));
      await sendWhatsApp(cart.phone, 'cart_reminder', {
        name: 'there',
        cart_url: cart.checkoutUrl ?? '',
      }).then(
        () => (whatsapp += 1),
        () => undefined,
      );
    }
  }
  return { email, whatsapp };
}
