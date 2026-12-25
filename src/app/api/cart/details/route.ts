/**
 * Route: what the bag collects before checkout. PAN is asked for here, not in checkout, because custom
 * checkout fields need Shopify Plus; it reaches the order as a note attribute.
 */
import { z } from 'zod';

import { GIFT_NOTE_MAX_LENGTH } from '@/features/commerce/gift-note';
import { trackCart } from '@/server/carts';
import { PAN_PATTERN } from '@/server/checkout';
import { HttpError, json, readJson, route } from '@/server/http';
import { normalisePhone } from '@/server/notify/whatsapp';
import { readCartId } from '@/server/session';
import {
  applyDiscountCodes,
  applyGiftCards,
  CART_ATTRIBUTES,
  getCart,
  setAttributes,
  setBuyerIdentity,
} from '@/server/shopify/cart';

const schema = z.object({
  pan: z
    .string()
    .trim()
    .toUpperCase()
    .regex(PAN_PATTERN, 'Enter a valid PAN, like ABCDE1234F')
    .optional(),
  panName: z.string().trim().max(120).optional(),
  email: z.email().optional(),
  phone: z.string().trim().max(20).optional(),
  marketingConsent: z.boolean().optional(),
  giftMessage: z.string().trim().max(GIFT_NOTE_MAX_LENGTH).optional(),
  discountCodes: z.array(z.string().trim().max(60)).max(5).optional(),
  giftCards: z.array(z.string().trim().max(60)).max(5).optional(),
});

export const POST = route(async (request: Request) => {
  const input = schema.parse(await readJson(request));
  const id = await readCartId();
  let cart = id ? await getCart(id) : null;
  if (!cart) throw new HttpError(404, 'No bag yet');
  const phone = input.phone ? normalisePhone(input.phone) : undefined;
  if (input.phone && !phone)
    throw new HttpError(400, 'Enter a valid mobile number');

  const attributes: Record<string, string> = {};
  if (input.pan) attributes[CART_ATTRIBUTES.pan] = input.pan;
  if (input.panName) attributes[CART_ATTRIBUTES.panName] = input.panName;
  if (input.marketingConsent !== undefined)
    attributes[CART_ATTRIBUTES.marketingConsent] = input.marketingConsent
      ? 'yes'
      : 'no';
  if (input.giftMessage !== undefined)
    attributes[CART_ATTRIBUTES.giftMessage] = input.giftMessage;
  if (Object.keys(attributes).length)
    cart = await setAttributes(cart, attributes);
  if (input.email || phone)
    cart = await setBuyerIdentity(cart.id, {
      email: input.email,
      phone: phone ? `+${phone}` : undefined,
    });
  if (input.discountCodes)
    cart = await applyDiscountCodes(cart.id, input.discountCodes);
  if (input.giftCards) cart = await applyGiftCards(cart.id, input.giftCards);

  // Only carts with a contact are worth remembering; reminders still need consent.
  if (cart.email || cart.phone)
    await trackCart(cart, {
      email: input.email,
      phone,
      marketingConsent: input.marketingConsent,
    });
  return json(cart);
});
