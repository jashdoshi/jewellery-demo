/** Domain contracts: price totals must stay consistent across every selector. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { calculateRingPrice, DEMO_FINE_GOLD_RATE_PAISE } from './pricing';
import type { RingSelection } from './pricing';

const DEFAULT_SELECTION: RingSelection = {
  carat: 18,
  colour: 'yellow',
  size: 14,
};

describe('ring price estimate', () => {
  it('shows an exact integer-paise breakup for the default ring', () => {
    const selection = DEFAULT_SELECTION;

    const price = calculateRingPrice(selection, DEMO_FINE_GOLD_RATE_PAISE);

    assert.deepEqual(price, {
      weightMilligrams: 3_400,
      ratePaise: 600_000,
      metalPaise: 2_040_000,
      makingPaise: 244_800,
      finishPaise: 0,
      taxPaise: 68_544,
      totalPaise: 2_353_344,
    });
  });
  it('charges the selected finishing cost and its illustrative tax', () => {
    const yellow = calculateRingPrice(
      DEFAULT_SELECTION,
      DEMO_FINE_GOLD_RATE_PAISE,
    );

    const white = calculateRingPrice(
      { ...DEFAULT_SELECTION, colour: 'white' },
      DEMO_FINE_GOLD_RATE_PAISE,
    );

    assert.equal(white.totalPaise - yellow.totalPaise, 66_950);
  });
  it('increases weight and total for larger ring sizes', () => {
    const small = calculateRingPrice(
      { ...DEFAULT_SELECTION, size: 10 },
      DEMO_FINE_GOLD_RATE_PAISE,
    );

    const large = calculateRingPrice(
      { ...DEFAULT_SELECTION, size: 20 },
      DEMO_FINE_GOLD_RATE_PAISE,
    );

    assert.ok(
      large.weightMilligrams > small.weightMilligrams &&
        large.totalPaise > small.totalPaise,
    );
  });
  it('recalculates the selected purity when the rate changes', () => {
    const initial = calculateRingPrice(
      { ...DEFAULT_SELECTION, carat: 22 },
      DEMO_FINE_GOLD_RATE_PAISE,
    );

    const updated = calculateRingPrice(
      { ...DEFAULT_SELECTION, carat: 22 },
      DEMO_FINE_GOLD_RATE_PAISE + 2_000,
    );

    assert.ok(
      updated.ratePaise > initial.ratePaise &&
        updated.totalPaise > initial.totalPaise,
    );
  });
  it('increases the estimate across the supported gold purities', () => {
    const carats = [14, 18, 22] as const;

    const totals = carats.map(
      (carat): number =>
        calculateRingPrice(
          { ...DEFAULT_SELECTION, carat },
          DEMO_FINE_GOLD_RATE_PAISE,
        ).totalPaise,
    );

    assert.ok(totals[0] < totals[1] && totals[1] < totals[2]);
  });
  // Malformed callers are simulated because runtime consumers can bypass static types.
  for (const invalidSelection of [
    { ...DEFAULT_SELECTION, carat: 24 },
    { ...DEFAULT_SELECTION, colour: 'blue' },
    { ...DEFAULT_SELECTION, size: 99 },
  ]) {
    it(`rejects an unsupported configuration (${JSON.stringify(invalidSelection)})`, () => {
      const selection = invalidSelection as RingSelection;

      const calculate = (): unknown =>
        calculateRingPrice(selection, DEMO_FINE_GOLD_RATE_PAISE);

      assert.throws(calculate, RangeError);
    });
  }
  for (const rate of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, 1.5]) {
    it(`rejects an invalid metal rate (${rate}) before calculating`, () => {
      const selection = DEFAULT_SELECTION;

      const calculate = (): unknown => calculateRingPrice(selection, rate);

      assert.throws(calculate, RangeError);
    });
  }
});
