/** Route: finishes Shopify sign-in, moves the visitor's wishlist onto the account and returns them where they were. */
import { completeLogin, currentCustomer } from '@/server/customers/account';
import { mergeWishlist } from '@/server/customers/wishlist';
import { siteUrl } from '@/server/env';
import { HttpError, route } from '@/server/http';
import { COOKIES, readSealed } from '@/server/session';

export const GET = route(async (request: Request) => {
  const params = new URL(request.url).searchParams;
  const code = params.get('code');
  const state = params.get('state');
  if (!code || !state)
    throw new HttpError(
      400,
      params.get('error_description') ?? 'Sign-in was cancelled',
    );
  const returnTo = await completeLogin(code, state);
  const [customer, visitor] = await Promise.all([
    currentCustomer(),
    readSealed(COOKIES.visitor),
  ]);
  if (customer && visitor)
    await mergeWishlist(visitor, customer.customerId).catch(() => undefined);
  return Response.redirect(`${siteUrl()}${returnTo}`, 302);
});
