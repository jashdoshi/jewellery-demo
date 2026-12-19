/** Route: can we deliver to this pin code, roughly when, and what shipping costs (?pincode=400001&amount=rupees). */
import { json, route } from '@/server/http';
import { checkPincode } from '@/server/shipping/shiprocket';

export const GET = route(async (request: Request) => {
  const params = new URL(request.url).searchParams;
  const amount = Number(params.get('amount') ?? 0);
  return json(
    await checkPincode(
      params.get('pincode') ?? '',
      Number.isFinite(amount) ? Math.round(amount * 100) : 0,
    ),
    {
      headers: { 'cache-control': 'public, s-maxage=3600' },
    },
  );
});
