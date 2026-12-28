import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { SHAPE_DRIFT, driftPosition, wrapPosition } from './scroll-row';

describe('wrapPosition', () => {
  const cases: ReadonlyArray<[string, number, number, number]> = [
    ['leave a position inside the first lap alone', 120, 900, 120],
    ['jump back a full lap once the copy is reached', 900, 900, 0],
    ['keep what is left over past the copy', 950, 900, 50],
    ['bring a position before the start into the lap', -30, 900, 870],
    ['leave the position alone while the row is not laid out', 400, 0, 400],
  ];

  for (const [behaviour, position, loopWidth, expected] of cases) {
    it(`should ${behaviour}`, () => {
      assert.equal(wrapPosition(position, loopWidth), expected);
    });
  }
});

describe('driftPosition', () => {
  it('should move the row at the drift speed', () => {
    const moved = driftPosition(100, SHAPE_DRIFT.maxFrameMs, 900);

    // Approximate: the wrap into one lap is floating-point arithmetic.
    const expected =
      100 + (SHAPE_DRIFT.pxPerSecond * SHAPE_DRIFT.maxFrameMs) / 1_000;
    assert.ok(Math.abs(moved - expected) < 1e-9, `got ${moved}`);
  });

  it('should not jump after a long pause between frames', () => {
    const afterStall = driftPosition(100, 5_000, 900);

    assert.equal(afterStall, driftPosition(100, SHAPE_DRIFT.maxFrameMs, 900));
  });

  it('should loop back to the start once a lap is done', () => {
    const wrapped = driftPosition(899.9, SHAPE_DRIFT.maxFrameMs, 900);

    assert.ok(
      wrapped < 2,
      `expected a position near the start, got ${wrapped}`,
    );
  });

  it('should stay still on the first frame', () => {
    assert.equal(driftPosition(100, 0, 900), 100);
  });
});
