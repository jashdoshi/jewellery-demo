/**
 * Application layer: mobile OTP for guest checkout.
 *
 * Shopify's own customer accounts sign in with emailed codes only, so phone verification runs here:
 * the code goes out on WhatsApp (an approved authentication template) or by SMS through MSG91, and a
 * verified phone is stored in a signed cookie and written onto the cart as an attribute.
 */
import 'server-only';

import { createHash, randomInt } from 'node:crypto';
import { eq } from 'drizzle-orm';

import { db, schema } from './db/client';
import { optionalEnv, requireEnv } from './env';
import { HttpError, safeEqual } from './http';
import { normalisePhone, sendWhatsApp } from './notify/whatsapp';

const CODE_TTL_MS = 10 * 60_000;
const RESEND_AFTER_MS = 45_000;
const MAX_ATTEMPTS = 5;

function hash(phone: string, code: string): string {
  return createHash('sha256')
    .update(`${requireEnv('SESSION_SECRET')}:${phone}:${code}`)
    .digest('hex');
}

async function deliver(phone: string, code: string): Promise<void> {
  if ((optionalEnv('OTP_CHANNEL') ?? 'whatsapp') === 'msg91') {
    const response = await fetch('https://control.msg91.com/api/v5/flow', {
      method: 'POST',
      headers: {
        authkey: requireEnv('MSG91_AUTH_KEY'),
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        template_id: requireEnv('MSG91_OTP_TEMPLATE_ID'),
        short_url: '0',
        recipients: [{ mobiles: phone, otp: code }],
      }),
    });
    if (!response.ok)
      throw new Error(`MSG91 ${response.status}: ${await response.text()}`);
    return;
  }
  await sendWhatsApp(phone, 'otp', { code });
}

export async function sendOtp(rawPhone: string): Promise<{ phone: string }> {
  const phone = normalisePhone(rawPhone);
  if (!phone) throw new HttpError(400, 'Enter a valid mobile number');
  const [existing] = await db()
    .select()
    .from(schema.otpCodes)
    .where(eq(schema.otpCodes.phone, phone));
  if (existing && Date.now() - existing.createdAt.getTime() < RESEND_AFTER_MS)
    throw new HttpError(
      429,
      'Please wait a moment before asking for another code',
    );
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const values = {
    codeHash: hash(phone, code),
    attempts: 0,
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
    createdAt: new Date(),
  };
  await db()
    .insert(schema.otpCodes)
    .values({ phone, ...values })
    .onConflictDoUpdate({ target: schema.otpCodes.phone, set: values });
  await deliver(phone, code);
  return { phone };
}

export async function verifyOtp(
  rawPhone: string,
  code: string,
): Promise<string> {
  const phone = normalisePhone(rawPhone);
  if (!phone) throw new HttpError(400, 'Enter a valid mobile number');
  const [row] = await db()
    .select()
    .from(schema.otpCodes)
    .where(eq(schema.otpCodes.phone, phone));
  if (!row || row.expiresAt.getTime() < Date.now())
    throw new HttpError(400, 'The code has expired. Ask for a new one');
  if (row.attempts >= MAX_ATTEMPTS)
    throw new HttpError(429, 'Too many tries. Ask for a new code');
  if (!safeEqual(row.codeHash, hash(phone, code.trim()))) {
    await db()
      .update(schema.otpCodes)
      .set({ attempts: row.attempts + 1 })
      .where(eq(schema.otpCodes.phone, phone));
    throw new HttpError(400, 'That code is not right');
  }
  await db().delete(schema.otpCodes).where(eq(schema.otpCodes.phone, phone));
  return phone;
}
