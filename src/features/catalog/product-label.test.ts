import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { productLabel } from './product-label';

describe('productLabel', () => {
  const cases: ReadonlyArray<[string, readonly string[], string | null]> = [
    [
      'show the words after label:',
      ['rings', 'label:Most loved'],
      'Most loved',
    ],
    ['accept the tag in any case', ['Label:New'], 'New'],
    ['trim spaces the owner typed', ['label:  Bestseller '], 'Bestseller'],
    [
      'use the first label when there are two',
      ['label:New', 'label:Most loved'],
      'New',
    ],
    ['skip an empty label', ['label:', 'label:Gift pick'], 'Gift pick'],
    ['show nothing for a product without one', ['rings', 'gifts'], null],
    [
      'not mistake a tag that only mentions a label',
      ['labelled', 'no-label:x'],
      null,
    ],
  ];

  for (const [behaviour, tags, expected] of cases) {
    it(`should ${behaviour}`, () => {
      assert.equal(productLabel(tags), expected);
    });
  }
});
