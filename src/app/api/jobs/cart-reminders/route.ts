/** Scheduled job (hourly): one reminder email and one WhatsApp per abandoned cart, only with consent. */
import { sendCartReminders } from '@/server/carts';
import { assertCron, json, route } from '@/server/http';

export const GET = route(async (request: Request) => {
  assertCron(request);
  return json(await sendCartReminders());
});
