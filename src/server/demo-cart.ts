/**
 * Infrastructure: a stand-in bag for local demos while Shopify is not connected. It mirrors the Shopify cart
 * adapter (get, create, add, update, remove) over the sample catalogue and keeps bags in this server's memory,
 * so they reset when the dev server restarts. Checkout is not offered: that route still answers "not live".
 * The bag route picks this only when `shopifyLive()` is false; see cart-gateway.ts.
 */
import 'server-only';

import { randomUUID } from 'node:crypto';

import { SAMPLE_RATES, sampleProducts } from './demo-catalog';
import { HttpError } from './http';
import type { Cart, CartLine, LineInput } from './shopify/cart';
import type { StoreProduct, StoreVariant } from './shopify/catalog';
import { pricingContext } from './storefront';

export const DEMO_CART = {
  idPrefix: 'demo-cart-',
  linePrefix: 'demo-line-',
  /** Matches the bag route's own per-line limit, so the demo refuses what Shopify would. */
  maxLineQuantity: 10,
} as const;

interface DemoLine {
  readonly id: string;
  readonly variantId: string;
  readonly quantity: number;
  readonly attributes: Readonly<Record<string, string>>;
}

export interface DemoCartState {
  readonly id: string;
  readonly lines: readonly DemoLine[];
}

export interface DemoPiece {
  readonly product: StoreProduct;
  readonly variant: StoreVariant;
}

type PieceLookup = (variantId: string) => DemoPiece | undefined;

const sameAttributes = (
  left: Readonly<Record<string, string>>,
  right: Readonly<Record<string, string>>,
): boolean => JSON.stringify(left) === JSON.stringify(right);

/** Adds lines the way Shopify does: the same piece with the same attributes adds to the line already there. */
export function addToState(
  state: DemoCartState,
  inputs: readonly LineInput[],
  newLineId: () => string,
): DemoCartState {
  const lines = [...state.lines];
  for (const input of inputs) {
    const attributes = input.attributes ?? {};
    const index = lines.findIndex(
      (line) =>
        line.variantId === input.variantId &&
        sameAttributes(line.attributes, attributes),
    );
    const existing = index >= 0 ? lines[index] : undefined;
    if (existing) {
      lines[index] = {
        ...existing,
        quantity: Math.min(
          existing.quantity + input.quantity,
          DEMO_CART.maxLineQuantity,
        ),
      };
    } else {
      lines.push({
        id: newLineId(),
        variantId: input.variantId,
        quantity: input.quantity,
        attributes,
      });
    }
  }
  return { ...state, lines };
}

/** Sets quantities; a quantity of 0 removes the line, as in Shopify. Unknown line ids are ignored. */
export function updateInState(
  state: DemoCartState,
  updates: readonly { id: string; quantity: number }[],
): DemoCartState {
  const quantities = new Map(
    updates.map((update) => [update.id, update.quantity]),
  );
  return {
    ...state,
    lines: state.lines
      .map((line) => ({
        ...line,
        quantity: quantities.get(line.id) ?? line.quantity,
      }))
      .filter((line) => line.quantity > 0),
  };
}

export function removeFromState(
  state: DemoCartState,
  lineIds: readonly string[],
): DemoCartState {
  const removed = new Set(lineIds);
  return {
    ...state,
    lines: state.lines.filter((line) => !removed.has(line.id)),
  };
}

/** Prices the bag from the catalogue, in the same shape the Shopify adapter returns. */
export function toCart(state: DemoCartState, lookup: PieceLookup): Cart {
  const lines = state.lines.flatMap((line): CartLine[] => {
    const piece = lookup(line.variantId);
    if (!piece) return [];
    const { product, variant } = piece;
    return [
      {
        id: line.id,
        quantity: line.quantity,
        variantId: variant.id,
        variantTitle: variant.title,
        productHandle: product.handle,
        productTitle: product.title,
        category: product.category,
        options: variant.options,
        image: variant.image ?? product.image,
        unitPaise: variant.pricePaise,
        totalPaise: variant.pricePaise * line.quantity,
        availableForSale: variant.availableForSale,
        attributes: line.attributes,
      },
    ];
  });
  const totalPaise = lines.reduce((sum, line) => sum + line.totalPaise, 0);
  return {
    id: state.id,
    checkoutUrl: '',
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotalPaise: totalPaise,
    totalPaise,
    attributes: {},
    email: null,
    phone: null,
    lines,
  };
}

// Kept on globalThis so a dev-server hot reload of this module does not empty everyone's bag.
const globalStore = globalThis as typeof globalThis & {
  __araahaDemoCarts?: Map<string, DemoCartState>;
};
const carts = (globalStore.__araahaDemoCarts ??= new Map());

/** Looks pieces up at today's prices, so the bag matches the product page. */
async function pieceLookup(): Promise<PieceLookup> {
  const context = await pricingContext();
  const pieces = new Map<string, DemoPiece>();
  for (const product of sampleProducts(
    context.rates ?? SAMPLE_RATES,
    context.settings,
  )) {
    for (const variant of product.variants)
      pieces.set(variant.id, { product, variant });
  }
  return (variantId) => pieces.get(variantId);
}

const newLineId = (): string => `${DEMO_CART.linePrefix}${randomUUID()}`;

async function save(state: DemoCartState): Promise<Cart> {
  carts.set(state.id, state);
  return toCart(state, await pieceLookup());
}

async function requireKnownPieces(lines: readonly LineInput[]): Promise<void> {
  const lookup = await pieceLookup();
  const unknown = lines.find((line) => !lookup(line.variantId));
  if (unknown)
    throw new HttpError(404, 'That piece is not in the sample catalogue');
}

function requireCart(cartId: string): DemoCartState {
  const state = carts.get(cartId);
  if (!state) throw new HttpError(404, 'No bag yet');
  return state;
}

export async function getDemoCart(cartId: string): Promise<Cart | null> {
  const state = carts.get(cartId);
  return state ? toCart(state, await pieceLookup()) : null;
}

export async function createDemoCart(
  lines: readonly LineInput[],
): Promise<Cart> {
  await requireKnownPieces(lines);
  const empty: DemoCartState = {
    id: `${DEMO_CART.idPrefix}${randomUUID()}`,
    lines: [],
  };
  return save(addToState(empty, lines, newLineId));
}

export async function addDemoLines(
  cartId: string,
  lines: readonly LineInput[],
): Promise<Cart> {
  await requireKnownPieces(lines);
  return save(addToState(requireCart(cartId), lines, newLineId));
}

export async function updateDemoLines(
  cartId: string,
  lines: readonly { id: string; quantity: number }[],
): Promise<Cart> {
  return save(updateInState(requireCart(cartId), lines));
}

export async function removeDemoLines(
  cartId: string,
  lineIds: readonly string[],
): Promise<Cart> {
  return save(removeFromState(requireCart(cartId), lineIds));
}
