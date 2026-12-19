/** Domain defaults: the starting settings before the owner changes anything in the pricing panel. */
import type { PricingSettings } from './types';

export const DEFAULT_SETTINGS: PricingSettings = {
  markupBps: 0,
  gstBps: 300,
  roundToPaise: 100,
  defaultMaking: { type: 'percent', value: 1_200, minPaise: 180_000 },
  makingByCategory: {},
  stoneRates: {},
  ordersPaused: false,
  enquireAbovePaise: 100_000_000,
  panAbovePaise: 20_000_000,
  requirePhoneOtp: false,
  maxRateChangeBps: 800,
  platinumPremiumBps: 0,
  shipping: { freeAbovePaise: 0, flatPaise: 0, pickupPincode: '400002' },
  loyalty: {
    pointsPerHundredRupees: 1,
    paisePerPoint: 100,
    minRedeemPoints: 500,
  },
};
