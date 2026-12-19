/** Infrastructure contracts: feed readings convert to paise per gram correctly. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { platinumPaisePerGram, readIndianRates, readKitcoBid } from './feeds';

describe('rate feeds', () => {
  it('reads the default Indian feed shape', () => {
    assert.deepEqual(
      readIndianRates({
        gold_24k_per_gram: '7,812.40',
        silver_999_per_gram: 92.5,
      }),
      {
        gold: 781_240,
        silver: 9_250,
      },
    );
  });
  it('converts Kitco dollars per ounce into paise per gram', () => {
    // $1,000/oz at ₹85 = ₹2,732.81/g
    assert.equal(platinumPaisePerGram(1_000, 8_500, 0), 273_281);
    assert.equal(platinumPaisePerGram(1_000, 8_500, 1_000), 300_609);
  });
  it('finds the bid in page markup', () => {
    assert.equal(readKitcoBid('<div>Bid</div><span>1,012.50</span>'), 1_012.5);
  });
});
