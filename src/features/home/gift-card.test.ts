import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { cardNoteSize } from './gift-card';
import type { CardNoteSize } from './gift-card';

describe('gift card note size', () => {
  const cases: ReadonlyArray<[number, CardNoteSize]> = [
    [0, 'large'],
    [70, 'large'],
    [71, 'medium'],
    [150, 'medium'],
    [151, 'small'],
    [300, 'small'],
  ];

  for (const [length, expected] of cases) {
    it(`should set a ${length}-character note ${expected}`, () => {
      const size = cardNoteSize(length);

      assert.equal(size, expected);
    });
  }
});
