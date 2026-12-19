/** Route: owner sign-in for the pricing panel. */
import { z } from 'zod';

import { loginAdmin } from '@/server/admin-auth';
import { json, readJson, route } from '@/server/http';

export const POST = route(async (request: Request) => {
  const { password } = z
    .object({ password: z.string().min(1).max(200) })
    .parse(await readJson(request));
  await loginAdmin(password);
  return json({ ok: true });
});
