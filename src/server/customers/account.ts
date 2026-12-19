/**
 * Infrastructure: customer sign-in through Shopify's Customer Account API (OAuth with PKCE).
 * Accounts, order history, addresses and the emailed sign-in codes all stay on Shopify; this keeps a
 * signed session cookie so the wishlist and loyalty points know who is signed in.
 */
import 'server-only';

import { createHash, randomBytes } from 'node:crypto';

import { requireEnv, siteUrl } from '../env';
import { HttpError } from '../http';
import { clearCookie, COOKIES, readSealed, writeSealed } from '../session';

interface Discovery {
  authorization_endpoint: string;
  token_endpoint: string;
  end_session_endpoint: string;
}

interface Session {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly idToken: string;
  readonly expiresAt: number;
  readonly customerId: string;
  readonly email: string | null;
}

const SESSION_SECONDS = 60 * 60 * 24 * 30;

async function discovery(): Promise<Discovery> {
  const response = await fetch(
    `https://${requireEnv('SHOPIFY_STORE_DOMAIN')}/.well-known/openid-configuration`,
    {
      next: { revalidate: 86_400 },
    },
  );
  if (!response.ok)
    throw new Error(`Customer account discovery failed: ${response.status}`);
  return (await response.json()) as Discovery;
}

async function graphqlEndpoint(): Promise<string> {
  const response = await fetch(
    `https://${requireEnv('SHOPIFY_STORE_DOMAIN')}/.well-known/customer-account-api`,
    {
      next: { revalidate: 86_400 },
    },
  );
  if (!response.ok)
    throw new Error(
      `Customer account API discovery failed: ${response.status}`,
    );
  return ((await response.json()) as { graphql_api: string }).graphql_api;
}

const callbackUrl = (): string => `${siteUrl()}/api/account/callback`;

/** Starts sign-in: stores the PKCE verifier and state, and returns Shopify's login URL. */
export async function beginLogin(returnTo = '/'): Promise<string> {
  const verifier = randomBytes(32).toString('base64url');
  const state = randomBytes(16).toString('base64url');
  const nonce = randomBytes(16).toString('base64url');
  await writeSealed(
    COOKIES.oauth,
    JSON.stringify({ verifier, state, nonce, returnTo }),
    600,
  );
  const url = new URL((await discovery()).authorization_endpoint);
  url.search = new URLSearchParams({
    client_id: requireEnv('SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID'),
    response_type: 'code',
    redirect_uri: callbackUrl(),
    scope: 'openid email customer-account-api:full',
    state,
    nonce,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
  }).toString();
  return url.toString();
}

async function token(params: Record<string, string>): Promise<{
  access_token: string;
  refresh_token: string;
  id_token?: string;
  expires_in: number;
}> {
  const response = await fetch((await discovery()).token_endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: requireEnv('SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID'),
      ...params,
    }),
  });
  if (!response.ok)
    throw new HttpError(401, `Sign-in failed: ${response.status}`);
  return response.json() as Promise<{
    access_token: string;
    refresh_token: string;
    id_token?: string;
    expires_in: number;
  }>;
}

/** Finishes sign-in and returns where to send the customer next. */
export async function completeLogin(
  code: string,
  state: string,
): Promise<string> {
  const pending = await readSealed(COOKIES.oauth);
  if (!pending) throw new HttpError(400, 'Sign-in expired. Please try again');
  const {
    verifier,
    state: expected,
    returnTo,
  } = JSON.parse(pending) as {
    verifier: string;
    state: string;
    returnTo: string;
  };
  if (state !== expected)
    throw new HttpError(400, 'Sign-in state did not match');
  const tokens = await token({
    grant_type: 'authorization_code',
    redirect_uri: callbackUrl(),
    code,
    code_verifier: verifier,
  });
  const profile = await customerQuery<{
    customer: { id: string; emailAddress: { emailAddress: string } | null };
  }>(
    tokens.access_token,
    'query { customer { id emailAddress { emailAddress } } }',
  );
  await saveSession({
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    idToken: tokens.id_token ?? '',
    expiresAt: Date.now() + tokens.expires_in * 1_000,
    customerId: profile.customer.id,
    email: profile.customer.emailAddress?.emailAddress ?? null,
  });
  await clearCookie(COOKIES.oauth);
  return returnTo.startsWith('/') ? returnTo : '/';
}

async function saveSession(session: Session): Promise<void> {
  await writeSealed(COOKIES.customer, JSON.stringify(session), SESSION_SECONDS);
}

/** The signed-in customer, refreshing the access token when it is close to expiry. */
export async function currentCustomer(): Promise<Session | null> {
  const raw = await readSealed(COOKIES.customer);
  if (!raw) return null;
  const session = JSON.parse(raw) as Session;
  if (session.expiresAt - Date.now() > 60_000) return session;
  try {
    const tokens = await token({
      grant_type: 'refresh_token',
      refresh_token: session.refreshToken,
    });
    const next = {
      ...session,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: Date.now() + tokens.expires_in * 1_000,
    };
    await saveSession(next);
    return next;
  } catch {
    await clearCookie(COOKIES.customer);
    return null;
  }
}

export async function logoutUrl(): Promise<string> {
  const raw = await readSealed(COOKIES.customer);
  await clearCookie(COOKIES.customer);
  const session = raw ? (JSON.parse(raw) as Session) : null;
  if (!session?.idToken) return '/';
  const url = new URL((await discovery()).end_session_endpoint);
  url.search = new URLSearchParams({
    id_token_hint: session.idToken,
    post_logout_redirect_uri: siteUrl(),
  }).toString();
  return url.toString();
}

export async function customerQuery<T>(
  accessToken: string,
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T> {
  const response = await fetch(await graphqlEndpoint(), {
    method: 'POST',
    headers: { authorization: accessToken, 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
    cache: 'no-store',
  });
  const body = (await response.json()) as {
    data?: T;
    errors?: { message: string }[];
  };
  if (!response.ok || body.errors?.length || !body.data)
    throw new Error(
      body.errors?.[0]?.message ?? `Customer API ${response.status}`,
    );
  return body.data;
}
