/** Route: "Refresh now" in the panel: pull rates and push prices without waiting for the schedule. */
import { requireAdmin } from '@/server/admin-auth';
import { json, route } from '@/server/http';
import { pushPrices } from '@/server/rates/push';
import { refreshRates } from '@/server/rates/service';

export const maxDuration = 300;

export const POST = route(async (request: Request) => {
  await requireAdmin();
  const onlyPush = new URL(request.url).searchParams.get('push') === 'only';
  const refresh = onlyPush ? null : await refreshRates();
  return json({ refresh, push: await pushPrices() });
});
