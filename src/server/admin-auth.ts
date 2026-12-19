/** Infrastructure: the owner's password-protected session for the pricing panel and order tools. */
import 'server-only';

import { createHash } from 'node:crypto';

import { requireEnv } from './env';
import { HttpError, safeEqual } from './http';
import { clearCookie, COOKIES, readSealed, writeSealed } from './session';

const SESSION_SECONDS = 12 * 3_600;
const digest = (value: string): string =>
  createHash('sha256').update(value).digest('hex');

export async function loginAdmin(password: string): Promise<void> {
  // Comparing digests keeps the comparison constant-time whatever the password length.
  if (!safeEqual(digest(password), digest(requireEnv('ADMIN_PASSWORD')))) {
    await new Promise((resolve): void => void setTimeout(resolve, 800));
    throw new HttpError(401, 'Wrong password');
  }
  await writeSealed(COOKIES.admin, 'owner', SESSION_SECONDS);
}

export async function logoutAdmin(): Promise<void> {
  await clearCookie(COOKIES.admin);
}

export async function isAdmin(): Promise<boolean> {
  return (await readSealed(COOKIES.admin)) === 'owner';
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin()))
    throw new HttpError(401, 'Sign in to the owner panel');
}
