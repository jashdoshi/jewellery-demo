/** Application layer: refreshes rates, keeps the last good one when a feed fails, applies overrides and alerts the owner. */
import 'server-only';

import { desc, eq } from 'drizzle-orm';

import { METALS } from '@/features/pricing';
import type { Metal, MetalRates, PricingSettings } from '@/features/pricing';

import { db, schema } from '../db/client';
import { alertEmail, layout, sendEmail } from '../notify/email';
import { getSettings } from '../settings';
import {
  fetchIndianRates,
  fetchPlatinumUsdPerOunce,
  fetchUsdInr,
  platinumPaisePerGram,
} from './feeds';
import type { FeedReading } from './feeds';

export type RateKey = Metal | 'usd_inr';
const RATE_KEYS: readonly RateKey[] = [...METALS, 'usd_inr'];

// Outer bounds in paise per gram (per dollar for usd_inr); anything outside is a broken reading.
const SANE_RANGE: Readonly<Record<RateKey, readonly [number, number]>> = {
  gold: [200_000, 10_000_000],
  silver: [2_000, 100_000],
  platinum: [100_000, 5_000_000],
  usd_inr: [5_000, 20_000],
};

export interface RateRow {
  readonly rate: number;
  readonly source: string;
  readonly at: string;
}

export interface RateBoard {
  /** What prices use right now: an active override, else the last good feed reading. */
  readonly effective: Partial<MetalRates>;
  readonly lastGood: Partial<Record<RateKey, RateRow>>;
  readonly overrides: Partial<
    Record<Metal, RateRow & { expiresAt: string | null }>
  >;
}

async function lastGood(key: RateKey): Promise<RateRow | undefined> {
  const [row] = await db()
    .select()
    .from(schema.rateHistory)
    .where(eq(schema.rateHistory.metal, key))
    .orderBy(desc(schema.rateHistory.createdAt))
    .limit(1);
  return row
    ? { rate: row.rate, source: row.source, at: row.createdAt.toISOString() }
    : undefined;
}

export async function getRateBoard(): Promise<RateBoard> {
  const now = Date.now();
  const [rows, overrideRows] = await Promise.all([
    Promise.all(
      RATE_KEYS.map(async (key) => [key, await lastGood(key)] as const),
    ),
    db().select().from(schema.rateOverrides),
  ]);
  const overrides: RateBoard['overrides'] = {};
  for (const row of overrideRows) {
    if (row.expiresAt && row.expiresAt.getTime() < now) continue;
    overrides[row.metal as Metal] = {
      rate: row.rate,
      source: row.note ? `override: ${row.note}` : 'override',
      at: row.createdAt.toISOString(),
      expiresAt: row.expiresAt?.toISOString() ?? null,
    };
  }
  const good = Object.fromEntries(
    rows.filter(([, row]) => row),
  ) as RateBoard['lastGood'];
  const effective: Partial<Record<Metal, number>> = {};
  for (const metal of METALS) {
    const rate = overrides[metal]?.rate ?? good[metal]?.rate;
    if (rate) effective[metal] = rate;
  }
  return { effective, lastGood: good, overrides };
}

/** Rates every metal must have before prices can be calculated. */
export function completeRates(
  effective: Partial<MetalRates>,
): MetalRates | null {
  return METALS.every((metal): boolean => Boolean(effective[metal]))
    ? (effective as MetalRates)
    : null;
}

/** Rejects readings outside the sane range or that jump further than the owner allows from the last good rate. */
export function checkReading(
  key: RateKey,
  rate: number,
  previous: number | undefined,
  settings: PricingSettings,
): string | null {
  const [low, high] = SANE_RANGE[key];
  if (!Number.isSafeInteger(rate) || rate < low || rate > high)
    return `${key} reading ${rate} is outside ${low}–${high}`;
  if (previous) {
    const changeBps = Math.abs(rate - previous) * (10_000 / previous);
    if (changeBps > settings.maxRateChangeBps)
      return `${key} moved ${(changeBps / 100).toFixed(1)}% since the last good rate (limit ${settings.maxRateChangeBps / 100}%)`;
  }
  return null;
}

export interface RefreshResult {
  readonly accepted: Partial<Record<RateKey, number>>;
  readonly failures: readonly string[];
  readonly changed: boolean;
}

/** Pulls every feed, stores the good readings, logs the bad ones and emails an alert if anything failed. */
export async function refreshRates(): Promise<RefreshResult> {
  const settings = await getSettings();
  const failures: string[] = [];
  const accepted: Partial<Record<RateKey, number>> = {};
  const [india, platinumUsd, fx] = await Promise.allSettled([
    fetchIndianRates(),
    fetchPlatinumUsdPerOunce(),
    fetchUsdInr(),
  ]);

  async function accept(key: RateKey, reading: FeedReading): Promise<void> {
    const previous = await lastGood(key);
    const problem = checkReading(key, reading.rate, previous?.rate, settings);
    if (problem) {
      failures.push(problem);
      await db()
        .insert(schema.rateFetchLog)
        .values({ metal: key, ok: false, message: problem });
      return;
    }
    await db()
      .insert(schema.rateHistory)
      .values({ metal: key, rate: reading.rate, source: reading.source });
    await db()
      .insert(schema.rateFetchLog)
      .values({
        metal: key,
        ok: true,
        message: `${reading.rate} from ${reading.source}`,
      });
    if (reading.rate !== previous?.rate) accepted[key] = reading.rate;
  }
  async function fail(
    keys: readonly RateKey[],
    reason: unknown,
  ): Promise<void> {
    const message = reason instanceof Error ? reason.message : String(reason);
    for (const key of keys) {
      failures.push(`${key}: ${message}`);
      await db()
        .insert(schema.rateFetchLog)
        .values({ metal: key, ok: false, message });
    }
  }

  if (india.status === 'fulfilled') {
    await accept('gold', india.value.gold);
    await accept('silver', india.value.silver);
  } else await fail(['gold', 'silver'], india.reason);

  if (fx.status === 'fulfilled') await accept('usd_inr', fx.value);
  else await fail(['usd_inr'], fx.reason);

  // Platinum needs today's dollar rate; the last good one is used when the FX feed failed.
  const paisePerUsd =
    fx.status === 'fulfilled'
      ? fx.value.rate
      : (await lastGood('usd_inr'))?.rate;
  if (platinumUsd.status === 'fulfilled' && paisePerUsd) {
    await accept('platinum', {
      rate: platinumPaisePerGram(
        platinumUsd.value.rate,
        paisePerUsd,
        settings.platinumPremiumBps,
      ),
      source: `kitco $${platinumUsd.value.rate}/oz @ ₹${(paisePerUsd / 100).toFixed(2)}`,
    });
  } else
    await fail(
      ['platinum'],
      platinumUsd.status === 'rejected'
        ? platinumUsd.reason
        : 'no USD/INR rate',
    );

  if (failures.length) await sendRateAlert(failures).catch(() => undefined);
  return {
    accepted,
    failures,
    changed: METALS.some((metal): boolean => accepted[metal] !== undefined),
  };
}

async function sendRateAlert(failures: readonly string[]): Promise<void> {
  await sendEmail({
    to: alertEmail(),
    subject: 'Rate feed problem: the site is using the last good rate',
    html: layout('A rate feed did not update', [
      'Prices on the site still use the last good rate. Set a manual override in the pricing panel if this lasts.',
      ...failures,
    ]),
  });
}

export async function setOverride(
  metal: Metal,
  rate: number,
  note?: string,
  expiresAt?: Date,
): Promise<void> {
  await db()
    .insert(schema.rateOverrides)
    .values({ metal, rate, note, expiresAt })
    .onConflictDoUpdate({
      target: schema.rateOverrides.metal,
      set: { rate, note, expiresAt, createdAt: new Date() },
    });
}

export async function clearOverride(metal: Metal): Promise<void> {
  await db()
    .delete(schema.rateOverrides)
    .where(eq(schema.rateOverrides.metal, metal));
}

export async function rateHistory(
  metal: RateKey,
  limit = 60,
): Promise<RateRow[]> {
  const rows = await db()
    .select()
    .from(schema.rateHistory)
    .where(eq(schema.rateHistory.metal, metal))
    .orderBy(desc(schema.rateHistory.createdAt))
    .limit(limit);
  return rows.map((row) => ({
    rate: row.rate,
    source: row.source,
    at: row.createdAt.toISOString(),
  }));
}

export async function recentFetchLog(
  limit = 40,
): Promise<
  { metal: string; ok: boolean; message: string | null; at: string }[]
> {
  const rows = await db()
    .select()
    .from(schema.rateFetchLog)
    .orderBy(desc(schema.rateFetchLog.createdAt))
    .limit(limit);
  return rows.map((row) => ({
    metal: row.metal,
    ok: row.ok,
    message: row.message,
    at: row.createdAt.toISOString(),
  }));
}
