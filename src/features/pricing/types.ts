/** Domain contracts: the product facts, rates and settings that decide a price. Money is integer paise, weight integer milligrams. */
export const METALS = ['gold', 'silver', 'platinum'] as const;
export type Metal = (typeof METALS)[number];

/** Paise per gram of fine metal: 24KT for gold, 999 for silver, pure for platinum. */
export type MetalRates = Readonly<Record<Metal, number>>;

export interface MakingCharge {
  /** percent: basis points of the metal value; per_gram: paise per gram; flat: paise. */
  readonly type: 'percent' | 'per_gram' | 'flat';
  readonly value: number;
  readonly minPaise?: number;
}

export interface Stone {
  readonly type: string;
  readonly quality?: string;
  readonly shape?: string;
  readonly carat?: number;
  readonly count?: number;
  readonly certificate?: string;
  /** A fixed price for this stone set; when absent the stone rate table prices it by carat. */
  readonly pricePaise?: number;
}

export interface PricingSettings {
  readonly markupBps: number;
  readonly gstBps: number;
  readonly roundToPaise: number;
  readonly defaultMaking: MakingCharge;
  /** Making charge by product type, e.g. { "Rings": {...} }, used when the product has none of its own. */
  readonly makingByCategory: Readonly<Record<string, MakingCharge>>;
  /** Paise per carat keyed "type" or "type:quality", e.g. "lab-diamond:VS1-F". */
  readonly stoneRates: Readonly<Record<string, number>>;
  readonly ordersPaused: boolean;
  /** Pieces priced above this show Enquire instead of Buy. 0 turns the limit off. */
  readonly enquireAbovePaise: number;
  /** Carts at or above this ask for PAN before checkout. */
  readonly panAbovePaise: number;
  readonly requirePhoneOtp: boolean;
  /** A feed reading that moves more than this from the last good rate is treated as a failure. */
  readonly maxRateChangeBps: number;
  /** Added to the converted Kitco platinum price for duty and premium. */
  readonly platinumPremiumBps: number;
  readonly shipping: {
    readonly freeAbovePaise: number;
    readonly flatPaise: number;
    readonly pickupPincode: string;
  };
  readonly loyalty: {
    readonly pointsPerHundredRupees: number;
    readonly paisePerPoint: number;
    readonly minRedeemPoints: number;
  };
}

/** One stone line of the breakup, as jewellers print it: what it is, how much, at what rate. */
export interface StoneLine {
  readonly label: string;
  readonly caratTotal: number | null;
  /** Null when the stone has a fixed price rather than a per-carat rate. */
  readonly ratePaisePerCarat: number | null;
  readonly count: number;
  readonly pricePaise: number;
}

export interface PriceBreakdown {
  readonly weightMilligrams: number;
  /** Metal plus stones, at 200 mg to the carat. */
  readonly grossWeightMilligrams: number;
  readonly ratePaisePerGram: number;
  readonly metalPaise: number;
  readonly stones: readonly StoneLine[];
  readonly stonesPaise: number;
  /** The making charge rule that applied, so the page can say how it was worked out. */
  readonly making: MakingCharge;
  readonly makingPaise: number;
  readonly markupPaise: number;
  readonly subtotalPaise: number;
  readonly gstPaise: number;
  /** What rounding the total up to the rupee added, so the lines add up to the total exactly. */
  readonly roundingPaise: number;
  readonly totalPaise: number;
}
