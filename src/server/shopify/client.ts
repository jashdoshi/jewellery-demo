/** Infrastructure: thin GraphQL clients for Shopify's Storefront API (public catalogue and cart) and Admin API (prices, orders). */
import 'server-only';

import { requireEnv } from '../env';

const API_VERSION = (): string => process.env.SHOPIFY_API_VERSION ?? '2026-10';

export class ShopifyError extends Error {
  constructor(
    message: string,
    readonly errors?: unknown,
  ) {
    super(message);
    this.name = 'ShopifyError';
  }
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: readonly { message: string }[];
}

async function request<T>(
  url: string,
  headers: Record<string, string>,
  query: string,
  variables: Record<string, unknown>,
  init?: RequestInit,
): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify({ query, variables }),
      ...init,
    });
    // Shopify throttles by leaky bucket; a short back-off clears most 429s and THROTTLED errors.
    const body =
      response.ok || response.status === 429
        ? ((await response.json()) as GraphQLResponse<T>)
        : undefined;
    const throttled =
      response.status === 429 ||
      body?.errors?.some((error): boolean => /throttled/i.test(error.message));
    if (throttled && attempt < 4) {
      await new Promise(
        (resolve): void => void setTimeout(resolve, 1_000 * 2 ** attempt),
      );
      continue;
    }
    if (!response.ok || !body)
      throw new ShopifyError(
        `Shopify ${response.status}`,
        await response.text().catch(() => ''),
      );
    if (body.errors?.length)
      throw new ShopifyError(body.errors[0].message, body.errors);
    if (!body.data) throw new ShopifyError('Shopify returned no data');
    return body.data;
  }
}

/** Public, read-mostly API: catalogue, search, cart and content. Cached per tag unless `cache: 'no-store'` is passed. */
export function storefront<T>(
  query: string,
  variables: Record<string, unknown> = {},
  options: { tags?: string[]; revalidate?: number; noStore?: boolean } = {},
): Promise<T> {
  const domain = requireEnv('SHOPIFY_STORE_DOMAIN');
  return request<T>(
    `https://${domain}/api/${API_VERSION()}/graphql.json`,
    {
      'X-Shopify-Storefront-Access-Token': requireEnv(
        'SHOPIFY_STOREFRONT_TOKEN',
      ),
    },
    query,
    variables,
    options.noStore
      ? { cache: 'no-store' }
      : {
          next: {
            tags: options.tags ?? ['shopify'],
            revalidate: options.revalidate ?? 300,
          },
        },
  );
}

/** Private API: only server code with the Admin token may change prices, orders and customers. */
export function admin<T>(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T> {
  const domain = requireEnv('SHOPIFY_STORE_DOMAIN');
  return request<T>(
    `https://${domain}/admin/api/${API_VERSION()}/graphql.json`,
    { 'X-Shopify-Access-Token': requireEnv('SHOPIFY_ADMIN_TOKEN') },
    query,
    variables,
    { cache: 'no-store' },
  );
}

/** Throws when a mutation reports user errors, which Shopify returns with a 200. */
export function assertNoUserErrors(
  userErrors:
    | readonly { field?: readonly string[] | null; message: string }[]
    | undefined,
  action: string,
): void {
  if (userErrors?.length)
    throw new ShopifyError(
      `${action}: ${userErrors.map((e) => e.message).join('; ')}`,
      userErrors,
    );
}

export function numericId(gid: string): string {
  return gid.split('/').pop()?.split('?')[0] ?? gid;
}

export function orderGid(id: string | number): string {
  return String(id).startsWith('gid://')
    ? String(id)
    : `gid://shopify/Order/${id}`;
}
