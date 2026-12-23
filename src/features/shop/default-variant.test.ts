import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { PricedProduct, PricedVariant } from '@/server/products';

import { defaultVariant } from './default-variant';

const SIZES = ['10', '12', '14', '16', '18'];

/** A ring in five sizes. Only the fields the rule reads are filled in. */
function ring(
  soldOut: readonly string[] = [],
): Pick<PricedProduct, 'product' | 'variants'> {
  const variants = SIZES.map((size): PricedVariant => ({
    id: size,
    title: size,
    options: [{ name: 'Ring size', value: size }],
    pricePaise: 0,
    breakdown: null,
    mode: soldOut.includes(size) ? 'sold_out' : 'buy',
  }));
  const product = {
    spec: { purity: '18KT', colour: 'yellow' },
    options: [{ name: 'Ring size', values: SIZES }],
  } as unknown as PricedProduct['product'];
  return { product, variants };
}

describe('defaultVariant', () => {
  it('should open on the middle size, so the first price is the typical one', () => {
    const data = ring();

    const variant = defaultVariant(data);

    assert.equal(variant.id, '14');
  });

  it('should pass over a sold-out middle size', () => {
    const data = ring(['14']);

    const variant = defaultVariant(data);

    assert.notEqual(variant.mode, 'sold_out');
  });
});
