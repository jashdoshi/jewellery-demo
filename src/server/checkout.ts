/** Application layer: the checks a cart passes before the buyer is sent to Shopify checkout. */
import 'server-only';

import type { PricingSettings } from '@/features/pricing';

import { CART_ATTRIBUTES } from './shopify/cart';
import type { Cart } from './shopify/cart';

export const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export type CheckoutBlock =
  | { readonly reason: 'orders_paused' }
  | { readonly reason: 'empty' }
  | { readonly reason: 'unavailable'; readonly lineIds: readonly string[] }
  | { readonly reason: 'enquire_only'; readonly lineIds: readonly string[] }
  | { readonly reason: 'pan_required'; readonly thresholdPaise: number }
  | { readonly reason: 'phone_unverified' };

/** True when a piece at this price should show Enquire instead of Buy. */
export function isEnquireOnly(
  unitPaise: number,
  settings: PricingSettings,
  productEnquireOnly = false,
): boolean {
  return (
    productEnquireOnly ||
    (settings.enquireAbovePaise > 0 && unitPaise > settings.enquireAbovePaise)
  );
}

/** Lists what stops checkout, in the order the buyer should fix them. Empty means go. */
export function checkoutBlocks(
  cart: Cart,
  settings: PricingSettings,
  verifiedPhone: string | null,
): CheckoutBlock[] {
  if (settings.ordersPaused) return [{ reason: 'orders_paused' }];
  if (!cart.lines.length) return [{ reason: 'empty' }];
  const blocks: CheckoutBlock[] = [];
  const unavailable = cart.lines
    .filter((line) => !line.availableForSale)
    .map((line) => line.id);
  if (unavailable.length)
    blocks.push({ reason: 'unavailable', lineIds: unavailable });
  const enquire = cart.lines
    .filter((line) => isEnquireOnly(line.unitPaise, settings))
    .map((line) => line.id);
  if (enquire.length) blocks.push({ reason: 'enquire_only', lineIds: enquire });
  // Indian rules ask for PAN on jewellery purchases of ₹2 lakh and above.
  if (
    cart.totalPaise >= settings.panAbovePaise &&
    !PAN_PATTERN.test(cart.attributes[CART_ATTRIBUTES.pan] ?? '')
  )
    blocks.push({
      reason: 'pan_required',
      thresholdPaise: settings.panAbovePaise,
    });
  if (settings.requirePhoneOtp && !verifiedPhone)
    blocks.push({ reason: 'phone_unverified' });
  return blocks;
}
