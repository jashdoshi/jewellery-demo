/** Route: sends a six-digit code to a mobile number for guest checkout. */
import { z } from 'zod';

import { json, readJson, route } from '@/server/http';
import { sendOtp } from '@/server/otp';

export const POST = route(async (request: Request) => {
  const { phone } = z
    .object({ phone: z.string().min(10).max(20) })
    .parse(await readJson(request));
  const sent = await sendOtp(phone);
  return json({
    ok: true,
    phone: `+${sent.phone.slice(0, 2)} ••••• ${sent.phone.slice(-4)}`,
  });
});
