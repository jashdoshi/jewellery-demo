/** Route: sends the customer to Shopify's sign-in (email code), then back to /api/account/callback. If sign-in is not set up yet, back to the account page with a note instead of an error. */
import { beginLogin } from '@/server/customers/account';

export async function GET(request: Request): Promise<Response> {
  const returnTo = new URL(request.url).searchParams.get('returnTo') ?? '/';
  try {
    return Response.redirect(await beginLogin(returnTo), 302);
  } catch {
    return Response.redirect(
      new URL('/account?signin=unavailable', request.url),
      302,
    );
  }
}
