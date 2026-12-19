/** Route: search-as-you-type suggestions. */
import { json, route } from '@/server/http';
import { suggest } from '@/server/shopify/catalog';
import { shopifyLive } from '@/server/storefront';

export const GET = route(async (request: Request) => {
  const q =
    new URL(request.url).searchParams.get('q')?.trim().slice(0, 100) ?? '';
  return json(
    q.length < 2 || !shopifyLive()
      ? { products: [], queries: [] }
      : await suggest(q),
  );
});
