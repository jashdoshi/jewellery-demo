/** Domain contracts: every price follows weight × purity rate + stones + making + markup + GST. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEFAULT_SETTINGS } from './defaults';
import {
  calculatePrice,
  parsePurity,
  PricingError,
  rateForPurity,
} from './engine';
import type { MetalRates, PricingSettings } from './types';

const RATES: MetalRates = { gold: 800_000, silver: 9_990, platinum: 300_000 };
const SETTINGS: PricingSettings = {
  ...DEFAULT_SETTINGS,
  markupBps: 500,
  stoneRates: { 'lab-diamond': 2_500_000, 'lab-diamond:VS1-F': 3_000_000 },
};

describe('purity rates', () => {
  it('derives carat rates from the 24KT rate', () => {
    assert.equal(rateForPurity('gold', '18KT', RATES), 600_000);
    assert.equal(rateForPurity('gold', '22k', RATES), 733_333);
    assert.equal(rateForPurity('gold', '24', RATES), 800_000);
  });
  it('derives sterling silver from the 999 rate', () => {
    assert.equal(rateForPurity('silver', '925', RATES), 9_250);
  });
  it('rejects unreadable purities', () => {
    assert.throws(() => parsePurity('gold', 'rose'), PricingError);
  });
});

describe('calculatePrice', () => {
  it('itemises a gold ring with a graded stone', () => {
    const price = calculatePrice(
      {
        metal: 'gold',
        purity: '18KT',
        weightMilligrams: 3_400,
        stones: [
          { type: 'lab-diamond', quality: 'VS1-F', carat: 0.5, count: 1 },
        ],
      },
      RATES,
      SETTINGS,
    );
    assert.deepEqual(price, {
      weightMilligrams: 3_400,
      grossWeightMilligrams: 3_500,
      ratePaisePerGram: 600_000,
      metalPaise: 2_040_000,
      stones: [
        {
          label: 'Lab-grown diamond, VS1-F',
          caratTotal: 0.5,
          ratePaisePerCarat: 3_000_000,
          count: 1,
          pricePaise: 1_500_000,
        },
      ],
      stonesPaise: 1_500_000,
      making: DEFAULT_SETTINGS.defaultMaking,
      makingPaise: 244_800,
      markupPaise: 189_240,
      subtotalPaise: 3_974_040,
      gstPaise: 119_221,
      roundingPaise: 39,
      totalPaise: 4_093_300,
    });
  });
  it('lists every line so the breakup adds up to the total exactly', () => {
    const price = calculatePrice(
      {
        metal: 'gold',
        purity: '18KT',
        weightMilligrams: 2_600,
        stones: [
          { type: 'lab-diamond', shape: 'oval', carat: 1, count: 1 },
          { type: 'lab-diamond', shape: 'round', carat: 0.02, count: 10 },
        ],
      },
      RATES,
      SETTINGS,
    );
    const lines =
      price.metalPaise +
      price.stones.reduce((sum, stone) => sum + stone.pricePaise, 0) +
      price.makingPaise +
      price.markupPaise +
      price.gstPaise +
      price.roundingPaise;
    assert.equal(lines, price.totalPaise);
    assert.equal(price.stones[1].caratTotal, 0.2);
    assert.equal(price.grossWeightMilligrams, 2_600 + 240);
  });
  it('prefers the product making charge over the default', () => {
    const price = calculatePrice(
      {
        metal: 'silver',
        purity: '925',
        weightMilligrams: 10_000,
        stones: [],
        making: { type: 'per_gram', value: 5_000 },
      },
      RATES,
      { ...SETTINGS, markupBps: 0 },
    );
    assert.equal(price.makingPaise, 50_000);
    assert.equal(price.metalPaise, 92_500);
  });
  it('fails loudly when a stone has no price', () => {
    assert.throws(
      () =>
        calculatePrice(
          {
            metal: 'gold',
            purity: '14',
            weightMilligrams: 1_000,
            stones: [{ type: 'emerald', carat: 1 }],
          },
          RATES,
          SETTINGS,
        ),
      PricingError,
    );
  });
});
