/** Infrastructure: Shiprocket for pin code checks, bookings and tracking. */
import 'server-only';

import { eq } from 'drizzle-orm';

import { db, schema } from '../db/client';
import { requireEnv } from '../env';
import { HttpError } from '../http';
import { getSettings } from '../settings';
import { fulfilWithTracking, getOrder } from '../shopify/orders';

const BASE = 'https://apiv2.shiprocket.in/v1/external';
let cachedToken: { value: string; expiresAt: number } | undefined;

async function token(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now())
    return cachedToken.value;
  const response = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: requireEnv('SHIPROCKET_EMAIL'),
      password: requireEnv('SHIPROCKET_PASSWORD'),
    }),
  });
  if (!response.ok) throw new Error(`Shiprocket login ${response.status}`);
  // Tokens last ten days; refresh after nine.
  cachedToken = {
    value: ((await response.json()) as { token: string }).token,
    expiresAt: Date.now() + 9 * 86_400_000,
  };
  return cachedToken.value;
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${await token()}`,
      'content-type': 'application/json',
      ...init.headers,
    },
    cache: 'no-store',
  });
  const body = (await response.json().catch(() => ({}))) as T & {
    message?: string;
  };
  if (!response.ok)
    throw new Error(
      `Shiprocket ${path} ${response.status}: ${body.message ?? ''}`,
    );
  return body;
}

export interface PincodeQuote {
  readonly pincode: string;
  readonly serviceable: boolean;
  readonly estimatedDays: number | null;
  readonly shippingPaise: number;
  readonly couriers: number;
}

/** Shipping rule: free above the owner's threshold, otherwise the flat charge. Set the same rule as a Shopify shipping rate. */
export function shippingCharge(
  cartPaise: number,
  rules: { freeAbovePaise: number; flatPaise: number },
): number {
  if (rules.freeAbovePaise > 0 && cartPaise >= rules.freeAbovePaise) return 0;
  return rules.flatPaise;
}

export async function checkPincode(
  pincode: string,
  cartPaise = 0,
  weightKg = 0.1,
): Promise<PincodeQuote> {
  if (!/^\d{6}$/.test(pincode))
    throw new HttpError(400, 'Pin codes have six digits');
  const settings = await getSettings();
  const params = new URLSearchParams({
    pickup_postcode: settings.shipping.pickupPincode,
    delivery_postcode: pincode,
    weight: String(weightKg),
    cod: '0',
    declared_value: String(Math.round(cartPaise / 100)),
  });
  const body = await call<{
    data?: {
      available_courier_companies?: { estimated_delivery_days?: string }[];
    };
  }>(`/courier/serviceability/?${params}`).catch(() => ({ data: undefined }));
  const couriers = body.data?.available_courier_companies ?? [];
  const days = couriers
    .map((courier) => Number(courier.estimated_delivery_days))
    .filter((value) => value > 0);
  return {
    pincode,
    serviceable: couriers.length > 0,
    estimatedDays: days.length ? Math.min(...days) : null,
    shippingPaise: shippingCharge(cartPaise, settings.shipping),
    couriers: couriers.length,
  };
}

/** Books a shipment for a Shopify order and assigns an AWB. Dimensions are the standard jewellery box. */
export async function bookShipment(
  orderId: string,
  box = { lengthCm: 15, breadthCm: 12, heightCm: 8, weightKg: 0.3 },
): Promise<{ awb: string; courier: string }> {
  const order = await getOrder(orderId);
  const address = order.shippingAddress;
  if (!address) throw new HttpError(400, 'Order has no shipping address');
  const created = await call<{ order_id: number; shipment_id: number }>(
    '/orders/create/adhoc',
    {
      method: 'POST',
      body: JSON.stringify({
        order_id: order.name,
        order_date: order.createdAt.slice(0, 10),
        pickup_location: requireEnv('SHIPROCKET_PICKUP_LOCATION'),
        billing_customer_name: address.name.split(' ')[0],
        billing_last_name: address.name.split(' ').slice(1).join(' '),
        billing_address: address.address1,
        billing_address_2: address.address2 ?? '',
        billing_city: address.city,
        billing_pincode: address.zip,
        billing_state: address.province,
        billing_country: address.country,
        billing_email: order.email ?? '',
        billing_phone: (address.phone ?? order.phone ?? '')
          .replace(/\D/g, '')
          .slice(-10),
        shipping_is_billing: true,
        order_items: order.lines.map((line) => ({
          name: line.title,
          sku: line.sku ?? line.title,
          units: line.quantity,
          selling_price: line.unitPaise / 100,
          hsn: line.hsn,
        })),
        payment_method: 'Prepaid',
        sub_total: order.subtotalPaise / 100,
        length: box.lengthCm,
        breadth: box.breadthCm,
        height: box.heightCm,
        weight: box.weightKg,
      }),
    },
  );
  const assigned = await call<{
    response?: { data?: { awb_code: string; courier_name: string } };
  }>('/courier/assign/awb', {
    method: 'POST',
    body: JSON.stringify({ shipment_id: created.shipment_id }),
  });
  const awb = assigned.response?.data?.awb_code ?? '';
  const courier = assigned.response?.data?.courier_name ?? '';
  await call('/courier/generate/pickup', {
    method: 'POST',
    body: JSON.stringify({ shipment_id: [created.shipment_id] }),
  }).catch(() => undefined);
  await db()
    .insert(schema.shipments)
    .values({
      shopifyOrderId: order.id,
      shiprocketOrderId: String(created.order_id),
      shipmentId: String(created.shipment_id),
      awb,
      courier,
      status: 'booked',
    })
    .onConflictDoUpdate({
      target: schema.shipments.shopifyOrderId,
      set: {
        shiprocketOrderId: String(created.order_id),
        shipmentId: String(created.shipment_id),
        awb,
        courier,
        status: 'booked',
        updatedAt: new Date(),
      },
    });
  if (awb)
    await fulfilWithTracking(order.id, {
      company: courier,
      number: awb,
      url: trackingUrl(awb),
    });
  return { awb, courier };
}

export function trackingUrl(awb: string): string {
  return `https://shiprocket.co/tracking/${awb}`;
}

/** Shiprocket tracking webhook: stores the status and returns the Shopify order id when it is delivered. */
export async function recordTracking(payload: {
  awb?: string;
  current_status?: string;
}): Promise<{ orderId: string; delivered: boolean } | null> {
  if (!payload.awb) return null;
  const [shipment] = await db()
    .select()
    .from(schema.shipments)
    .where(eq(schema.shipments.awb, String(payload.awb)));
  if (!shipment) return null;
  const status = String(payload.current_status ?? '').toUpperCase();
  await db()
    .update(schema.shipments)
    .set({ status, updatedAt: new Date() })
    .where(eq(schema.shipments.shopifyOrderId, shipment.shopifyOrderId));
  return {
    orderId: shipment.shopifyOrderId,
    delivered: status === 'DELIVERED',
  };
}
