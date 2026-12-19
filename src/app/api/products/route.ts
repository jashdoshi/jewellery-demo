/** Route: catalogue listing as product tiles, with search (?q), filters (category, metal, carat, colour, shape, price band), sorting and paging. */
import { parseListingParams } from '@/features/catalog/listing';
import { json, route } from '@/server/http';
import { findCards, findListing } from '@/server/storefront';

export const GET = route(async (request: Request) => {
  const search = new URL(request.url).searchParams;
  const handles = search.get('handles');
  // ?handles=a,b returns those tiles, for the wishlist.
  if (handles)
    return json({
      products: await findCards(
        handles.split(',').filter(Boolean).slice(0, 48),
      ),
    });
  const params = parseListingParams(Object.fromEntries(search));
  const limit = Math.min(Math.max(Number(search.get('first')) || 24, 1), 48);
  const listing = await findListing(search.get('collection') ?? 'all', params);
  return json({ ...listing, products: listing.products.slice(0, limit) });
});
