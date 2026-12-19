/** Route: turns points into a single-use discount code for the signed-in customer. */
import { z } from 'zod';

import { currentCustomer } from '@/server/customers/account';
import { redeem } from '@/server/customers/loyalty';
import { HttpError, json, readJson, route } from '@/server/http';

export const POST = route(async (request: Request) => {
  const customer = await currentCustomer();
  if (!customer) throw new HttpError(401, 'Sign in to redeem points');
  const { points } = z
    .object({ points: z.number().int().positive() })
    .parse(await readJson(request));
  return json(await redeem(customer.customerId, points));
});
