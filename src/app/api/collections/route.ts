/** Route: every collection, for menus and category pages. */
import { json, route } from '@/server/http';
import { listCollections } from '@/server/shopify/catalog';

export const GET = route(async () => json(await listCollections()));
