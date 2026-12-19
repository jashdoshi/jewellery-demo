/** Route: signs the customer out here and on Shopify. */
import { logoutUrl } from '@/server/customers/account';
import { route } from '@/server/http';

export const GET = route(async () => Response.redirect(await logoutUrl(), 302));
