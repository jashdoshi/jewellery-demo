/** Public feature API: client hooks and analytics for wiring the storefront to the backend. */
export { CartError, useCart } from './use-cart';
export type { ClientCart, ClientCartLine, CheckoutBlock } from './use-cart';
export { useWishlist } from './use-wishlist';
export { useGiftNote } from './use-gift-note';
export {
  finalGiftNote,
  GIFT_NOTE_MAX_LENGTH,
  giftNoteCharactersLeft,
} from './gift-note';
export { track } from './analytics';
export { Analytics } from './AnalyticsScripts';
export { api, NOT_LIVE_MESSAGE } from './api';
export type { ApiResult } from './api';
