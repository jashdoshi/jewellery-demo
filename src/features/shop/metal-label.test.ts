import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { metalLabel } from './metal-label';

describe('metalLabel', () => {
  const cases: [string, Parameters<typeof metalLabel>, string][] = [
    [
      'names gold by purity and colour',
      ['gold', '18KT', 'yellow'],
      '18KT yellow gold',
    ],
    ['leaves colour out for silver', ['silver', '925', 'yellow'], '925 silver'],
    ['still reads well without a purity or colour', ['gold', '', ''], 'gold'],
    ['says Metal when none is recorded', [undefined, '18KT', 'rose'], 'Metal'],
  ];
  for (const [name, input, expected] of cases) {
    it(`should ${name}`, () => {
      const label = metalLabel(...input);

      assert.equal(label, expected);
    });
  }
});
