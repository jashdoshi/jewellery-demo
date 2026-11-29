/** Domain layer: deterministic, integer-paise estimates for the demo gold ring. */
export const CARATS = [14, 18, 22] as const;
export const RING_SIZES = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] as const;
export const GOLD_COLOURS = [
  { id: 'yellow', label: 'Yellow gold', finishPaise: 0 },
  { id: 'rose', label: 'Rose gold', finishPaise: 35_000 },
  { id: 'white', label: 'White gold', finishPaise: 65_000 },
] as const;
export const DEMO_FINE_GOLD_RATE_PAISE = 800_000;
export const DEMO_RATE_CHANGES_PAISE = [2_000, -3_000, 1_000] as const;
export const PRICE_NOTE =
  '* Indicative demo pricing, not a market quote. Weight varies with ring size and purity. Metal rates, making charges and the illustrative 3% tax are for demonstration. Final weight, current rates and applicable taxes must be confirmed before purchase.';

export interface RingSelection {
  readonly carat: (typeof CARATS)[number];
  readonly colour: (typeof GOLD_COLOURS)[number]['id'];
  readonly size: (typeof RING_SIZES)[number];
}
export interface PriceBreakdown {
  readonly weightMilligrams: number;
  readonly ratePaise: number;
  readonly metalPaise: number;
  readonly makingPaise: number;
  readonly finishPaise: number;
  readonly taxPaise: number;
  readonly totalPaise: number;
}
const BASE_WEIGHT_MILLIGRAMS = 3_400;
const BASE_RING_SIZE = 14;
const WEIGHT_PER_SIZE_MILLIGRAMS = 80;
const DENSITY_PERMILLE = { 14: 900, 18: 1_000, 22: 1_080 } as const;
const MAKING_BASIS_POINTS = 1_200;
const MIN_MAKING_PAISE = 180_000;
const DEMO_TAX_BASIS_POINTS = 300;
const BASIS_POINTS_DIVISOR = 10_000;
const PURE_GOLD_CARAT = 24;
const MAX_DEMO_RATE_PAISE = 10_000_000;
const MILLIGRAMS_PER_GRAM = 1_000;
const PAISE_PER_RUPEE = 100;

/** Calculates a complete estimate; rejects unsupported options and invalid demo rates. */
export function calculateRingPrice(
  selection: RingSelection,
  fineGoldRatePaise: number,
): PriceBreakdown {
  const colour = GOLD_COLOURS.find(
    (option): boolean => option.id === selection.colour,
  );
  if (
    !CARATS.includes(selection.carat) ||
    !RING_SIZES.includes(selection.size) ||
    !colour ||
    !Number.isSafeInteger(fineGoldRatePaise) ||
    fineGoldRatePaise <= 0 ||
    fineGoldRatePaise > MAX_DEMO_RATE_PAISE
  ) {
    throw new RangeError('Unsupported ring configuration or metal rate.');
  }
  const weightMilligrams = Math.round(
    ((BASE_WEIGHT_MILLIGRAMS +
      (selection.size - BASE_RING_SIZE) * WEIGHT_PER_SIZE_MILLIGRAMS) *
      DENSITY_PERMILLE[selection.carat]) /
      MILLIGRAMS_PER_GRAM,
  );
  const ratePaise = Math.round(
    (fineGoldRatePaise * selection.carat) / PURE_GOLD_CARAT,
  );
  const metalPaise = Math.round(
    (weightMilligrams * ratePaise) / MILLIGRAMS_PER_GRAM,
  );
  const makingPaise = Math.max(
    MIN_MAKING_PAISE,
    Math.round((metalPaise * MAKING_BASIS_POINTS) / BASIS_POINTS_DIVISOR),
  );
  const subtotalPaise = metalPaise + makingPaise + colour.finishPaise;
  const taxPaise = Math.round(
    (subtotalPaise * DEMO_TAX_BASIS_POINTS) / BASIS_POINTS_DIVISOR,
  );
  return {
    weightMilligrams,
    ratePaise,
    metalPaise,
    makingPaise,
    finishPaise: colour.finishPaise,
    taxPaise,
    totalPaise: subtotalPaise + taxPaise,
  };
}

/** Formats an integer-paise estimate using Indian currency grouping. */
export function formatPrice(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(paise / PAISE_PER_RUPEE);
}
