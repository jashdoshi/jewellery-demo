/** Infrastructure: small signed cookies for the cart id, a verified phone, the anonymous wishlist id and the owner session. */
import 'server-only';

import { createHmac, randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';

import { requireEnv } from './env';
import { safeEqual } from './http';

export const COOKIES = {
  cart: 'ah_cart',
  phone: 'ah_phone',
  visitor: 'ah_visitor',
  admin: 'ah_admin',
  customer: 'ah_customer',
  oauth: 'ah_oauth',
} as const;

const secure = process.env.NODE_ENV === 'production';

function sign(value: string): string {
  return createHmac('sha256', requireEnv('SESSION_SECRET'))
    .update(value)
    .digest('base64url');
}

/** `value.expiry.signature`, so the value can be read back only if this server wrote it and it has not expired. */
export function seal(value: string, maxAgeSeconds: number): string {
  const body = `${Buffer.from(value).toString('base64url')}.${Math.floor(Date.now() / 1_000) + maxAgeSeconds}`;
  return `${body}.${sign(body)}`;
}

export function unseal(sealed: string | undefined): string | null {
  if (!sealed) return null;
  const [value, expiry, signature] = sealed.split('.');
  if (!value || !expiry || !signature) return null;
  if (!safeEqual(sign(`${value}.${expiry}`), signature)) return null;
  if (Number(expiry) < Date.now() / 1_000) return null;
  return Buffer.from(value, 'base64url').toString();
}

export async function readSealed(name: string): Promise<string | null> {
  return unseal((await cookies()).get(name)?.value);
}

export async function writeSealed(
  name: string,
  value: string,
  maxAgeSeconds: number,
): Promise<void> {
  (await cookies()).set(name, seal(value, maxAgeSeconds), {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeSeconds,
  });
}

export async function clearCookie(name: string): Promise<void> {
  (await cookies()).delete(name);
}

/** The cart id lives in a plain httpOnly cookie; it is already an unguessable Shopify token. */
export async function readCartId(): Promise<string | null> {
  return (await cookies()).get(COOKIES.cart)?.value ?? null;
}

export async function writeCartId(cartId: string): Promise<void> {
  (await cookies()).set(COOKIES.cart, cartId, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

/** An anonymous id so a wishlist works before the visitor signs in. */
export async function visitorId(): Promise<string> {
  const existing = await readSealed(COOKIES.visitor);
  if (existing) return existing;
  const id = `visitor:${randomUUID()}`;
  await writeSealed(COOKIES.visitor, id, 60 * 60 * 24 * 365);
  return id;
}
