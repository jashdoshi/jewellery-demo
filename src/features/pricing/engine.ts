/** Domain layer: weight × the rate for that purity + stones + making + markup + GST, all in integer paise. */
import type {
  MakingCharge,
  Metal,
  MetalRates,
  PriceBreakdown,
  PricingSettings,
  Stone,
  StoneLine,
} from './types';

const BASIS_POINTS = 10_000;
const MILLIGRAMS_PER_GRAM = 1_000;
// What the feed's rate is quoted against: 24 carat, 999 fine silver, pure platinum.
const FINE_BASIS: Readonly<Record<Metal, number>> = {
  gold: 24,
  silver: 999,
  platinum: 1_000,
};

export class PricingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PricingError';
  }
}

/** Reads "18KT", "18k", "925" or "950" into the number the fine basis is measured in. */
export function parsePurity(metal: Metal, purity: string): number {
  const value = Number.parseFloat(purity.replace(/[^0-9.]/g, ''));
  const max = FINE_BASIS[metal];
  if (!Number.isFinite(value) || value <= 0 || value > Math.max(max, 1_000))
    throw new PricingError(`Unreadable ${metal} purity "${purity}"`);
  return Math.min(value, max);
}

/** The rate for one purity, worked out from the fine rate: 18KT gold is 18/24 of the 24KT rate. */
export function rateForPurity(
  metal: Metal,
  purity: string,
  rates: MetalRates,
): number {
  const fineRate = rates[metal];
  if (!Number.isSafeInteger(fineRate) || fineRate <= 0)
    throw new PricingError(`No ${metal} rate available`);
  return Math.round(
    (fineRate * parsePurity(metal, purity)) / FINE_BASIS[metal],
  );
}

const MILLIGRAMS_PER_CARAT = 200;

function stoneRate(
  stone: Stone,
  stoneRates: PricingSettings['stoneRates'],
): number | undefined {
  return (
    (stone.quality && stoneRates[`${stone.type}:${stone.quality}`]) ||
    stoneRates[stone.type]
  );
}

/** "Lab-grown diamond, oval, VS1-F" */
export function stoneLabel(stone: Stone): string {
  const kind =
    stone.type === 'lab-diamond'
      ? 'Lab-grown diamond'
      : stone.type.charAt(0).toUpperCase() +
        stone.type.slice(1).replace(/-/g, ' ');
  return [kind, stone.shape, stone.quality].filter(Boolean).join(', ');
}

export function stoneLine(
  stone: Stone,
  stoneRates: PricingSettings['stoneRates'],
): StoneLine {
  const count = stone.count ?? 1;
  return {
    label: stoneLabel(stone),
    caratTotal: stone.carat
      ? Math.round(stone.carat * count * 1_000) / 1_000
      : null,
    ratePaisePerCarat:
      stone.pricePaise === undefined
        ? (stoneRate(stone, stoneRates) ?? null)
        : null,
    count,
    pricePaise: stonePrice(stone, stoneRates),
  };
}

export function stonePrice(
  stone: Stone,
  stoneRates: PricingSettings['stoneRates'],
): number {
  if (stone.pricePaise !== undefined) return stone.pricePaise;
  const rate = stoneRate(stone, stoneRates);
  if (!rate || !stone.carat)
    throw new PricingError(
      `No price or stone rate for ${stone.type}${stone.quality ? ` ${stone.quality}` : ''}`,
    );
  return Math.round(rate * stone.carat * (stone.count ?? 1));
}

export function makingPrice(
  making: MakingCharge,
  metalPaise: number,
  weightMilligrams: number,
): number {
  const raw =
    making.type === 'percent'
      ? (metalPaise * making.value) / BASIS_POINTS
      : making.type === 'per_gram'
        ? (weightMilligrams * making.value) / MILLIGRAMS_PER_GRAM
        : making.value;
  return Math.max(Math.round(raw), making.minPaise ?? 0);
}

export interface PriceInput {
  readonly metal: Metal;
  readonly purity: string;
  readonly weightMilligrams: number;
  readonly stones: readonly Stone[];
  readonly making?: MakingCharge;
  readonly category?: string;
}

/** Calculates the full breakup. GST applies to the whole piece, and the total rounds up to `roundToPaise`. */
export function calculatePrice(
  input: PriceInput,
  rates: MetalRates,
  settings: PricingSettings,
): PriceBreakdown {
  if (
    !Number.isSafeInteger(input.weightMilligrams) ||
    input.weightMilligrams <= 0
  )
    throw new PricingError('Weight must be a positive number of milligrams');
  const ratePaisePerGram = rateForPurity(input.metal, input.purity, rates);
  const metalPaise = Math.round(
    (input.weightMilligrams * ratePaisePerGram) / MILLIGRAMS_PER_GRAM,
  );
  const stones = input.stones.map((stone): StoneLine =>
    stoneLine(stone, settings.stoneRates),
  );
  const stonesPaise = stones.reduce(
    (sum, line): number => sum + line.pricePaise,
    0,
  );
  const caratTotal = stones.reduce(
    (sum, line): number => sum + (line.caratTotal ?? 0),
    0,
  );
  const making =
    input.making ??
    (input.category ? settings.makingByCategory[input.category] : undefined) ??
    settings.defaultMaking;
  const makingPaise = makingPrice(making, metalPaise, input.weightMilligrams);
  const beforeMarkup = metalPaise + stonesPaise + makingPaise;
  const markupPaise = Math.round(
    (beforeMarkup * settings.markupBps) / BASIS_POINTS,
  );
  const subtotalPaise = beforeMarkup + markupPaise;
  const gstPaise = Math.round((subtotalPaise * settings.gstBps) / BASIS_POINTS);
  const step = Math.max(1, settings.roundToPaise);
  const totalPaise = Math.ceil((subtotalPaise + gstPaise) / step) * step;
  return {
    weightMilligrams: input.weightMilligrams,
    grossWeightMilligrams:
      input.weightMilligrams + Math.round(caratTotal * MILLIGRAMS_PER_CARAT),
    ratePaisePerGram,
    metalPaise,
    stones,
    stonesPaise,
    making,
    makingPaise,
    markupPaise,
    subtotalPaise,
    gstPaise,
    roundingPaise: totalPaise - subtotalPaise - gstPaise,
    totalPaise,
  };
}

/** Shopify takes prices as decimal rupee strings. */
export function paiseToDecimal(paise: number): string {
  return (paise / 100).toFixed(2);
}

export function decimalToPaise(amount: string | number): number {
  return Math.round(Number(amount) * 100);
}
