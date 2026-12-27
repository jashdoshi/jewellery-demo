/** UI adapter: the bag, shared by every component that subscribes (the header count, the bag drawer, Add to bag). */
'use client';

import { useCallback, useSyncExternalStore } from 'react';

import { track } from './analytics';

export interface ClientCartLine {
  readonly id: string;
  readonly quantity: number;
  readonly variantId: string;
  readonly variantTitle: string;
  readonly productHandle: string;
  readonly productTitle: string;
  readonly unitPaise: number;
  readonly totalPaise: number;
  readonly image: { url: string; altText: string | null } | null;
}

export interface ClientCart {
  readonly id: string | null;
  readonly count: number;
  readonly subtotalPaise: number;
  readonly totalPaise: number;
  readonly attributes: Readonly<Record<string, string>>;
  readonly email?: string | null;
  readonly phone?: string | null;
  readonly lines: readonly ClientCartLine[];
}

export type CheckoutBlock = {
  readonly reason: string;
  readonly lineIds?: readonly string[];
  readonly thresholdPaise?: number;
};

const EMPTY: ClientCart = {
  id: null,
  count: 0,
  subtotalPaise: 0,
  totalPaise: 0,
  attributes: {},
  lines: [],
};
let snapshot: ClientCart = EMPTY;
let loaded = false;
/** True once the first read of the bag has answered, so pages can tell "empty" from "not read yet". */
let ready = false;
const listeners = new Set<() => void>();

function publish(next: ClientCart): ClientCart {
  snapshot = next;
  ready = true;
  listeners.forEach((listener) => listener());
  return next;
}

/** Thrown when the bag cannot change; `notLive` means the shop is not connected yet. */
export class CartError extends Error {
  constructor(
    message: string,
    readonly notLive: boolean,
    readonly detail?: unknown,
  ) {
    super(message);
    this.name = 'CartError';
  }
}

async function request(
  method: string,
  url: string,
  body?: unknown,
): Promise<ClientCart> {
  const response = await fetch(url, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new CartError(
      response.status === 503
        ? 'The bag opens when the shop goes live.'
        : (data.error ?? 'Could not update the bag'),
      response.status === 503,
      data.detail,
    );
  return publish(data as ClientCart);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!loaded) {
    loaded = true;
    void request('GET', '/api/cart').catch((): void => {
      // A failed first read still settles the bag as empty, so nothing waits on it forever.
      ready = true;
      listeners.forEach((item) => item());
    });
  }
  return () => listeners.delete(listener);
}

/** `count` drives the bag number in the header. */
export function useCart(): {
  cart: ClientCart;
  add: (
    variantId: string,
    quantity?: number,
    attributes?: Record<string, string>,
  ) => Promise<ClientCart>;
  setQuantity: (lineId: string, quantity: number) => Promise<ClientCart>;
  remove: (lineId: string) => Promise<ClientCart>;
  saveDetails: (details: {
    pan?: string;
    panName?: string;
    email?: string;
    phone?: string;
    marketingConsent?: boolean;
    giftMessage?: string;
    discountCodes?: string[];
    giftCards?: string[];
  }) => Promise<ClientCart>;
  checkout: () => Promise<
    { ok: true; checkoutUrl: string } | { ok: false; blocks: CheckoutBlock[] }
  >;
} {
  const cart = useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => EMPTY,
  );
  const add = useCallback(
    async (
      variantId: string,
      quantity = 1,
      attributes?: Record<string, string>,
    ) => {
      const next = await request('POST', '/api/cart', {
        lines: [{ variantId, quantity, attributes }],
      });
      track('add_to_cart', { variantId, quantity });
      return next;
    },
    [],
  );
  const setQuantity = useCallback(
    (lineId: string, quantity: number) =>
      request('PATCH', '/api/cart', { lines: [{ id: lineId, quantity }] }),
    [],
  );
  const remove = useCallback(
    (lineId: string) => request('DELETE', '/api/cart', { lineIds: [lineId] }),
    [],
  );
  const saveDetails = useCallback(
    (details: object) => request('POST', '/api/cart/details', details),
    [],
  );
  const checkout = useCallback(async () => {
    const response = await fetch('/api/cart/checkout', { method: 'POST' });
    const data = await response.json().catch(() => ({
      ok: false,
      blocks: [{ reason: response.status === 503 ? 'not_live' : 'error' }],
    }));
    if (!response.ok && !data.blocks)
      return {
        ok: false as const,
        blocks: [{ reason: response.status === 503 ? 'not_live' : 'error' }],
      };
    if (data.ok) {
      track('begin_checkout', { value: snapshot.totalPaise / 100 });
      window.location.href = data.checkoutUrl;
    }
    return data;
  }, []);
  return { cart, add, setQuantity, remove, saveDetails, checkout };
}

/** Whether the bag has been read at least once; false during the first load and on the server. */
export function useCartReady(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => ready,
    () => false,
  );
}
