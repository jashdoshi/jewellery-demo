/** Scheduled job (daily): backs up the database and catalogue, keeping seven days. */
import { runBackup } from '@/server/backup';
import { assertCron, json, route } from '@/server/http';

export const maxDuration = 300;

export const GET = route(async (request: Request) => {
  assertCron(request);
  return json(await runBackup());
});
