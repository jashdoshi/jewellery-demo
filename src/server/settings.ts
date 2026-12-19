/** Data layer: the owner's pricing settings, stored as one JSON row and merged over the defaults. */
import 'server-only';

import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { DEFAULT_SETTINGS } from '@/features/pricing';
import type { PricingSettings } from '@/features/pricing';

import { db, schema } from './db/client';

const KEY = 'pricing';

const making = z.object({
  type: z.enum(['percent', 'per_gram', 'flat']),
  value: z.number().nonnegative(),
  minPaise: z.number().int().nonnegative().optional(),
});
const paise = z.number().int().nonnegative();

/** Every field optional, so the panel can save one change at a time. */
export const settingsPatchSchema = z
  .object({
    markupBps: z.number().int().min(0).max(10_000),
    gstBps: z.number().int().min(0).max(5_000),
    roundToPaise: z.number().int().min(1).max(100_000),
    defaultMaking: making,
    makingByCategory: z.record(z.string(), making),
    stoneRates: z.record(z.string(), paise),
    ordersPaused: z.boolean(),
    enquireAbovePaise: paise,
    panAbovePaise: paise,
    requirePhoneOtp: z.boolean(),
    maxRateChangeBps: z.number().int().min(50).max(10_000),
    platinumPremiumBps: z.number().int().min(0).max(5_000),
    shipping: z
      .object({
        freeAbovePaise: paise,
        flatPaise: paise,
        pickupPincode: z.string().regex(/^\d{6}$/),
      })
      .partial(),
    loyalty: z
      .object({
        pointsPerHundredRupees: z.number().min(0),
        paisePerPoint: paise,
        minRedeemPoints: z.number().int().min(0),
      })
      .partial(),
  })
  .partial();

export type SettingsPatch = z.infer<typeof settingsPatchSchema>;

function merge(stored: SettingsPatch): PricingSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    shipping: { ...DEFAULT_SETTINGS.shipping, ...stored.shipping },
    loyalty: { ...DEFAULT_SETTINGS.loyalty, ...stored.loyalty },
  };
}

export async function getSettings(): Promise<PricingSettings> {
  const [row] = await db()
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, KEY));
  const parsed = settingsPatchSchema.safeParse(row?.value ?? {});
  return merge(parsed.success ? parsed.data : {});
}

export async function updateSettings(
  patch: SettingsPatch,
): Promise<PricingSettings> {
  const [row] = await db()
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, KEY));
  const current = settingsPatchSchema.parse(row?.value ?? {});
  const next: SettingsPatch = {
    ...current,
    ...patch,
    ...(patch.shipping
      ? { shipping: { ...current.shipping, ...patch.shipping } }
      : {}),
    ...(patch.loyalty
      ? { loyalty: { ...current.loyalty, ...patch.loyalty } }
      : {}),
  };
  await db()
    .insert(schema.settings)
    .values({ key: KEY, value: next })
    .onConflictDoUpdate({
      target: schema.settings.key,
      set: { value: next, updatedAt: new Date() },
    });
  return merge(next);
}
