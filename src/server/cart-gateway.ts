/** Application layer: the bag's storage. Shopify when it is connected, the in-memory demo bag until then. */
import 'server-only';

import {
  addDemoLines,
  createDemoCart,
  getDemoCart,
  removeDemoLines,
  updateDemoLines,
} from './demo-cart';
import {
  addLines,
  createCart,
  getCart,
  removeLines,
  updateLines,
} from './shopify/cart';
import type { Cart, LineInput } from './shopify/cart';
import { shopifyLive } from './storefront';

export interface CartGateway {
  readonly get: (cartId: string) => Promise<Cart | null>;
  readonly create: (lines: readonly LineInput[]) => Promise<Cart>;
  readonly add: (cartId: string, lines: readonly LineInput[]) => Promise<Cart>;
  readonly update: (
    cartId: string,
    lines: readonly { id: string; quantity: number }[],
  ) => Promise<Cart>;
  readonly remove: (
    cartId: string,
    lineIds: readonly string[],
  ) => Promise<Cart>;
}

const SHOPIFY: CartGateway = {
  get: getCart,
  create: createCart,
  add: addLines,
  update: updateLines,
  remove: removeLines,
};

const DEMO: CartGateway = {
  get: getDemoCart,
  create: createDemoCart,
  add: addDemoLines,
  update: updateDemoLines,
  remove: removeDemoLines,
};

/** Chosen per request, so connecting Shopify takes effect without code changes. */
export function cartGateway(): CartGateway {
  return shopifyLive() ? SHOPIFY : DEMO;
}
