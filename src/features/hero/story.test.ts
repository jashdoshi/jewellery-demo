/** Domain tests: verify scroll boundaries and reversible story transitions. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { clampUnit, getStage, transition } from './story';

describe('scroll narrative', () => {
  it('keeps overscroll and invalid values inside the story', () => {
    const inputs = [-2, 0, 0.5, 1, 4, Number.NaN];

    const positions = inputs.map(clampUnit);

    assert.deepEqual(positions, [0, 0, 0.5, 1, 1, 0]);
  });
  it('changes chapters exactly at their narrative boundaries', () => {
    const positions = [0, 0.279, 0.28, 0.779, 0.78, 1];

    const stages = positions.map(getStage);

    assert.deepEqual(stages, [0, 0, 1, 1, 2, 2]);
  });
  it('holds a transition outside its range and reverses without history', () => {
    const positions = [0, 0.2, 0.5, 0.8, 1, 0.5];

    const values = positions.map((position: number): number =>
      transition(position, 0.2, 0.8),
    );

    assert.deepEqual(
      values.map((value: number): number => Math.round(value * 100)),
      [0, 0, 50, 100, 100, 50],
    );
  });
});
