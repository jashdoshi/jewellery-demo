/** Route: checks the code, remembers the verified phone for 30 days and puts it on the bag. */
import { z } from 'zod';

import { json, readJson, route } from '@/server/http';
import { verifyOtp } from '@/server/otp';
import { COOKIES, readCartId, writeSealed } from '@/server/session';
import { getCart, setBuyerIdentity } from '@/server/shopify/cart';

export const POST = route(async (request: Request) => {
  const { phone, code } = z
    .object({
      phone: z.string().min(10).max(20),
      code: z.string().regex(/^\d{6}$/),
    })
    .parse(await readJson(request));
  const verified = await verifyOtp(phone, code);
  await writeSealed(COOKIES.phone, verified, 30 * 86_400);
  const cartId = await readCartId();
  if (cartId && (await getCart(cartId)))
    await setBuyerIdentity(cartId, { phone: `+${verified}` });
  return json({ ok: true });
});
