/** Domain contracts: metafields parse safely and each variant picks the right weight. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseProductSpec, priceInputFor, variantOptions } from './spec';

describe('product spec', () => {
  it('reads metafields and flags broken JSON instead of throwing', () => {
    const spec = parseProductSpec({
      metal: 'Gold',
      purity: '18KT',
      weight_mg: '3400',
      stones: '{oops',
    });
    assert.equal(spec.metal, 'gold');
    assert.deepEqual(spec.stones, []);
    assert.deepEqual(spec.problems, ['stones']);
  });
  it('picks the weight for the chosen size and purity', () => {
    const spec = parseProductSpec({
      metal: 'gold',
      purity: '18KT',
      weight_mg: '3400',
      size_weights: '{"22KT":{"12":3900},"12":3300}',
    });
    const options = variantOptions([
      { name: 'Ring size', value: '12' },
      { name: 'Purity', value: '22KT' },
    ]);
    const input = priceInputFor(spec, options);
    assert.ok('weightMilligrams' in input);
    assert.equal(input.weightMilligrams, 3_900);
    const plain = priceInputFor(spec, { size: '12' });
    assert.ok('weightMilligrams' in plain);
    assert.equal(plain.weightMilligrams, 3_300);
  });
  it('explains why a product cannot be priced', () => {
    assert.deepEqual(priceInputFor(parseProductSpec({}), {}), {
      unpriceable: 'no metal',
    });
  });
});
