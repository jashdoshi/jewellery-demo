/** UI adapter: sends one event to Google Analytics and Meta Pixel when they are loaded. */
'use client';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

const META_EVENTS: Record<string, string> = {
  add_to_cart: 'AddToCart',
  begin_checkout: 'InitiateCheckout',
  view_item: 'ViewContent',
  add_to_wishlist: 'AddToWishlist',
  generate_lead: 'Lead',
  search: 'Search',
};

export function track(
  event: string,
  params: Record<string, unknown> = {},
): void {
  if (typeof window === 'undefined') return;
  window.gtag?.('event', event, { currency: 'INR', ...params });
  const meta = META_EVENTS[event];
  if (meta) window.fbq?.('track', meta, { currency: 'INR', ...params });
}
