import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { layoutGrid } from './film-layout';

/** Products as a count per run, films by shape and side: "4 tall-left 4 band-left". */
const describeGrid = (count: number, films = ['a', 'b']): string => {
  const parts: (string | number)[] = [];
  for (const cell of layoutGrid(count, films, 'end')) {
    const last = parts.length - 1;
    if (cell.kind === 'film') parts.push(`${cell.shape}-${cell.side}`);
    else if (typeof parts[last] === 'number') parts[last] += 1;
    else parts.push(1);
  }
  return parts.join(' ');
};

describe('layoutGrid', () => {
  const cases: [string, number, string][] = [
    [
      'shows only the closing film when there is nothing to sell',
      0,
      'band-left',
    ],
    ['finishes a short row with a film', 2, '2 half-right band-left'],
    ['leaves a full row alone', 4, '4 band-left'],
    ['puts a one-row film beside two products', 6, '4 half-left 2 band-left'],
    ['puts a two-row film beside four products', 8, '4 tall-left 4 band-left'],
    [
      'alternates sides down a long page',
      16,
      '4 tall-left 8 tall-right 4 band-left',
    ],
  ];
  for (const [name, count, expected] of cases)
    it(name, () => {
      assert.equal(describeGrid(count), expected);
    });

  it('shows every product once and in order', () => {
    const shown = layoutGrid(37, ['a', 'b'], null).flatMap((cell) =>
      cell.kind === 'product' ? [cell.index] : [],
    );

    assert.deepEqual(
      shown,
      Array.from({ length: 37 }, (_, index) => index),
    );
  });

  it('adds no films when none are given', () => {
    const cells = layoutGrid(9, [], null);

    assert.equal(
      cells.every((cell) => cell.kind === 'product'),
      true,
    );
  });
});
