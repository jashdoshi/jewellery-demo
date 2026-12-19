/** Route: owner sign-out. */
import { logoutAdmin } from '@/server/admin-auth';
import { json, route } from '@/server/http';

export const POST = route(async () => {
  await logoutAdmin();
  return json({ ok: true });
});
