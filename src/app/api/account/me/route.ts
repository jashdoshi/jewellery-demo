/** Route: who is signed in, with their points. Orders and addresses are managed on Shopify's account pages. */
import { currentCustomer } from '@/server/customers/account';
import { pointsBalance } from '@/server/customers/loyalty';
import { isConfigured } from '@/server/env';
import { json, route } from '@/server/http';

export const GET = route(async () => {
  const customer = await currentCustomer();
  if (!customer) return json({ signedIn: false });
  return json({
    signedIn: true,
    email: customer.email,
    points: isConfigured('DATABASE_URL')
      ? await pointsBalance(customer.customerId)
      : null,
    accountUrl: process.env.SHOPIFY_ACCOUNT_URL ?? null,
  });
});
