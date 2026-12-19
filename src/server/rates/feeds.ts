/**
 * Infrastructure: the three rate sources. Each returns paise per gram of fine metal (or paise per dollar).
 *
 * The Indian bullion feed has not been chosen yet. `fetchIndianRates` reads any JSON endpoint set in
 * INDIA_RATES_URL; adjust `readIndianRates` to the provider's response shape once it is picked
 * (IBJA via a reseller, MCX via a data vendor, or a provider such as GoldAPI / Metals.dev with INR).
 */
import 'server-only';

import { optionalEnv, requireEnv } from '../env';

const GRAMS_PER_TROY_OUNCE = 31.1034768;
const TIMEOUT_MS = 15_000;

export interface FeedReading {
  readonly rate: number;
  readonly source: string;
}

async function getJson(
  url: string,
  headers: Record<string, string> = {},
): Promise<unknown> {
  const response = await fetch(url, {
    headers,
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok)
    throw new Error(`${new URL(url).host} answered ${response.status}`);
  return response.json();
}

async function getText(url: string): Promise<string> {
  const response = await fetch(url, {
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { 'user-agent': 'Mozilla/5.0 (AraahaRates/1.0)' },
  });
  if (!response.ok)
    throw new Error(`${new URL(url).host} answered ${response.status}`);
  return response.text();
}

function pick(source: unknown, path: string): number {
  const value = path
    .split('.')
    .reduce<unknown>(
      (node, key): unknown =>
        node && typeof node === 'object'
          ? (node as Record<string, unknown>)[key]
          : undefined,
      source,
    );
  const number =
    typeof value === 'string'
      ? Number.parseFloat(value.replace(/,/g, ''))
      : Number(value);
  if (!Number.isFinite(number) || number <= 0)
    throw new Error(`Feed field "${path}" is missing or not a number`);
  return number;
}

/**
 * Maps the provider's JSON to rupees per gram. Defaults read `{ gold_24k_per_gram, silver_999_per_gram }`;
 * set INDIA_RATES_GOLD_PATH / INDIA_RATES_SILVER_PATH (dot paths) and INDIA_RATES_SILVER_UNIT=kg if the
 * provider quotes silver per kilogram, as most Indian feeds do.
 */
export function readIndianRates(body: unknown): {
  gold: number;
  silver: number;
} {
  const goldRupees = pick(
    body,
    optionalEnv('INDIA_RATES_GOLD_PATH') ?? 'gold_24k_per_gram',
  );
  const silverRaw = pick(
    body,
    optionalEnv('INDIA_RATES_SILVER_PATH') ?? 'silver_999_per_gram',
  );
  const silverRupees =
    optionalEnv('INDIA_RATES_SILVER_UNIT') === 'kg'
      ? silverRaw / 1_000
      : silverRaw;
  return {
    gold: Math.round(goldRupees * 100),
    silver: Math.round(silverRupees * 100),
  };
}

export async function fetchIndianRates(): Promise<{
  gold: FeedReading;
  silver: FeedReading;
}> {
  const url = requireEnv('INDIA_RATES_URL');
  const key = optionalEnv('INDIA_RATES_API_KEY');
  const header = optionalEnv('INDIA_RATES_API_KEY_HEADER') ?? 'x-api-key';
  const rates = readIndianRates(
    await getJson(url, key ? { [header]: key } : {}),
  );
  const source = new URL(url).host;
  return {
    gold: { rate: rates.gold, source },
    silver: { rate: rates.silver, source },
  };
}

/**
 * Kitco has no official API. KITCO_PLATINUM_URL may point at a licensed Kitco data feed (JSON, set
 * KITCO_PLATINUM_PATH) or at the public platinum page, which is read for the bid in US dollars per ounce.
 * Check Kitco's terms before relying on the public page in production.
 */
export async function fetchPlatinumUsdPerOunce(): Promise<FeedReading> {
  const url =
    optionalEnv('KITCO_PLATINUM_URL') ??
    'https://www.kitco.com/charts/platinum';
  const path = optionalEnv('KITCO_PLATINUM_PATH');
  if (path) return { rate: pick(await getJson(url), path), source: 'kitco' };
  return { rate: readKitcoBid(await getText(url)), source: 'kitco' };
}

/** Finds the platinum bid on Kitco's page. Their markup changes; the panel's manual override covers a broken read. */
export function readKitcoBid(html: string): number {
  const patterns = [
    /"bid"\s*:\s*"?([\d,]+\.?\d*)/i,
    /Bid[^0-9]{0,200}?([\d,]{3,6}\.\d{2})/i,
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      const value = Number.parseFloat(match[1].replace(/,/g, ''));
      if (value > 100 && value < 20_000) return value;
    }
  }
  throw new Error('Could not find the platinum bid on the Kitco page');
}

/** US dollar to rupee in paise per dollar. Defaults to the free open.er-api.com feed. */
export async function fetchUsdInr(): Promise<FeedReading> {
  const url =
    optionalEnv('FX_RATES_URL') ?? 'https://open.er-api.com/v6/latest/USD';
  const body = await getJson(url);
  return {
    rate: Math.round(
      pick(body, optionalEnv('FX_RATES_INR_PATH') ?? 'rates.INR') * 100,
    ),
    source: new URL(url).host,
  };
}

/** Converts US dollars per troy ounce into paise per gram, adding duty and premium in basis points. */
export function platinumPaisePerGram(
  usdPerOunce: number,
  paisePerUsd: number,
  premiumBps: number,
): number {
  return Math.round(
    ((usdPerOunce * paisePerUsd) / GRAMS_PER_TROY_OUNCE) *
      (1 + premiumBps / 10_000),
  );
}
