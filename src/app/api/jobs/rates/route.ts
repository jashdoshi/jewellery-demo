/** Scheduled job (twice a day): pulls rates and, if any moved, pushes new prices to every Shopify product. */
import { assertCron, json, route } from '@/server/http';
import { pushPrices } from '@/server/rates/push';
import { refreshRates } from '@/server/rates/service';

export const maxDuration = 300;

export const GET = route(async (request: Request) => {
  assertCron(request);
  const refresh = await refreshRates();
  const push = refresh.changed ? await pushPrices() : null;
  return json({ refresh, push });
});
