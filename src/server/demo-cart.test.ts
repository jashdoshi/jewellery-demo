import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { sampleProducts } from './demo-catalog';
import {
  DEMO_CART,
  addToState,
  removeFromState,
  toCart,
  updateInState,
} from './demo-cart';
import type { DemoCartState, DemoPiece } from './demo-cart';

const products = sampleProducts();
const pieces = new Map<string, DemoPiece>(
  products.flatMap((product) =>
    product.variants.map((variant): [string, DemoPiece] => [
      variant.id,
      { product, variant },
    ]),
  ),
);
const lookup = (variantId: string): DemoPiece | undefined =>
  pieces.get(variantId);
const [first, second] = [...pieces.values()];

const lineIds = (): (() => string) => {
  let next = 0;
  return () => `line-${(next += 1)}`;
};
const empty: DemoCartState = { id: 'demo-cart-test', lines: [] };

describe('demo bag', () => {
  it('should add a new piece as its own line', () => {
    const state = addToState(
      empty,
      [{ variantId: first.variant.id, quantity: 1 }],
      lineIds(),
    );

    const cart = toCart(state, lookup);

    assert.equal(cart.count, 1);
    assert.equal(cart.lines[0]?.productHandle, first.product.handle);
    assert.equal(cart.totalPaise, first.variant.pricePaise);
  });

  it('should add to the existing line when the same piece is added again', () => {
    const newId = lineIds();
    const once = addToState(
      empty,
      [{ variantId: first.variant.id, quantity: 1 }],
      newId,
    );

    const twice = addToState(
      once,
      [{ variantId: first.variant.id, quantity: 2 }],
      newId,
    );

    assert.equal(twice.lines.length, 1);
    assert.equal(twice.lines[0]?.quantity, 3);
  });

  it('should keep the same piece with a different gift note on its own line', () => {
    const newId = lineIds();
    const plain = addToState(
      empty,
      [{ variantId: first.variant.id, quantity: 1 }],
      newId,
    );

    const noted = addToState(
      plain,
      [
        {
          variantId: first.variant.id,
          quantity: 1,
          attributes: { note: 'For Ma' },
        },
      ],
      newId,
    );

    assert.equal(noted.lines.length, 2);
  });

  it('should not let a line pass the per-line limit', () => {
    const state = addToState(
      empty,
      [
        { variantId: first.variant.id, quantity: 8 },
        { variantId: first.variant.id, quantity: 8 },
      ],
      lineIds(),
    );

    assert.equal(state.lines[0]?.quantity, DEMO_CART.maxLineQuantity);
  });

  it('should total every line at its quantity', () => {
    const state = addToState(
      empty,
      [
        { variantId: first.variant.id, quantity: 2 },
        { variantId: second.variant.id, quantity: 1 },
      ],
      lineIds(),
    );

    const cart = toCart(state, lookup);

    assert.equal(cart.count, 3);
    assert.equal(
      cart.totalPaise,
      first.variant.pricePaise * 2 + second.variant.pricePaise,
    );
  });

  it('should drop a line when its quantity is set to 0', () => {
    const state = addToState(
      empty,
      [{ variantId: first.variant.id, quantity: 1 }],
      lineIds(),
    );

    const updated = updateInState(state, [{ id: 'line-1', quantity: 0 }]);

    assert.equal(updated.lines.length, 0);
  });

  it('should remove only the lines asked for', () => {
    const state = addToState(
      empty,
      [
        { variantId: first.variant.id, quantity: 1 },
        { variantId: second.variant.id, quantity: 1 },
      ],
      lineIds(),
    );

    const removed = removeFromState(state, ['line-1']);

    assert.deepEqual(
      removed.lines.map((line) => line.id),
      ['line-2'],
    );
  });

  it('should leave out a line whose piece is no longer in the catalogue', () => {
    const state: DemoCartState = {
      id: 'demo-cart-test',
      lines: [
        { id: 'gone', variantId: 'retired', quantity: 1, attributes: {} },
      ],
    };

    const cart = toCart(state, lookup);

    assert.equal(cart.count, 0);
    assert.equal(cart.lines.length, 0);
  });
});
