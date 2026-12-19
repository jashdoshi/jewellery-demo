/** Route: the rate board for the panel; POST sets a manual override, DELETE clears it. Prices are re-pushed after either. */
import { z } from 'zod';

import { requireAdmin } from '@/server/admin-auth';
import { json, readJson, route } from '@/server/http';
import { pushPrices } from '@/server/rates/push';
import {
  clearOverride,
  getRateBoard,
  rateHistory,
  recentFetchLog,
  setOverride,
} from '@/server/rates/service';

export const maxDuration = 300;

export const GET = route(async () => {
  await requireAdmin();
  const [board, gold, silver, platinum, log] = await Promise.all([
    getRateBoard(),
    rateHistory('gold', 30),
    rateHistory('silver', 30),
    rateHistory('platinum', 30),
    recentFetchLog(20),
  ]);
  return json({ board, history: { gold, silver, platinum }, log });
});

const metal = z.enum(['gold', 'silver', 'platinum']);

export const POST = route(async (request: Request) => {
  await requireAdmin();
  const input = z
    .object({
      metal,
      ratePaise: z.number().int().positive(),
      note: z.string().max(200).optional(),
      expiresAt: z.iso.datetime().optional(),
    })
    .parse(await readJson(request));
  await setOverride(
    input.metal,
    input.ratePaise,
    input.note,
    input.expiresAt ? new Date(input.expiresAt) : undefined,
  );
  return json({ board: await getRateBoard(), push: await pushPrices() });
});

export const DELETE = route(async (request: Request) => {
  await requireAdmin();
  const input = z.object({ metal }).parse(await readJson(request));
  await clearOverride(input.metal);
  return json({ board: await getRateBoard(), push: await pushPrices() });
});
