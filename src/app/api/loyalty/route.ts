/** Route: the signed-in customer's points balance and history. */
import { currentCustomer } from '@/server/customers/account';
import { pointsBalance, pointsHistory } from '@/server/customers/loyalty';
import { HttpError, json, route } from '@/server/http';
import { getSettings } from '@/server/settings';

export const GET = route(async () => {
  const customer = await currentCustomer();
  if (!customer) throw new HttpError(401, 'Sign in to see your points');
  const [balance, history, settings] = await Promise.all([
    pointsBalance(customer.customerId),
    pointsHistory(customer.customerId),
    getSettings(),
  ]);
  return json({
    balance,
    valuePaise: balance * settings.loyalty.paisePerPoint,
    minRedeemPoints: settings.loyalty.minRedeemPoints,
    history,
  });
});
