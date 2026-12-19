/** Route: markup, making charges, stone rates, limits and the pause switch. Price-affecting changes re-push prices. */
import { requireAdmin } from '@/server/admin-auth';
import { json, readJson, route } from '@/server/http';
import { pushPrices } from '@/server/rates/push';
import {
  getSettings,
  settingsPatchSchema,
  updateSettings,
} from '@/server/settings';

export const maxDuration = 300;

const PRICE_FIELDS = [
  'markupBps',
  'gstBps',
  'roundToPaise',
  'defaultMaking',
  'makingByCategory',
  'stoneRates',
  'platinumPremiumBps',
];

export const GET = route(async () => {
  await requireAdmin();
  return json(await getSettings());
});

export const PUT = route(async (request: Request) => {
  await requireAdmin();
  const patch = settingsPatchSchema.parse(await readJson(request));
  const settings = await updateSettings(patch);
  const repricing = Object.keys(patch).some((key) =>
    PRICE_FIELDS.includes(key),
  );
  return json({ settings, push: repricing ? await pushPrices() : null });
});
