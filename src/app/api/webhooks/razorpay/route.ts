/** Route: Razorpay webhook for payment links (subscribe to payment_link.paid). */
import { claimEvent } from '@/server/db/events';
import { json, route } from '@/server/http';
import {
  onPaymentLinkPaid,
  verifyRazorpaySignature,
} from '@/server/payments/razorpay';

export const POST = route(async (request: Request) => {
  const body = await request.text();
  verifyRazorpaySignature(
    body,
    request.headers.get('x-razorpay-signature') ?? '',
  );
  const eventId = request.headers.get('x-razorpay-event-id');
  if (eventId && !(await claimEvent(`razorpay:${eventId}`)))
    return json({ ok: true, duplicate: true });
  const event = JSON.parse(body) as {
    event: string;
    payload: { payment_link?: { entity: { id: string; amount_paid: number } } };
  };
  if (event.event === 'payment_link.paid' && event.payload.payment_link)
    await onPaymentLinkPaid(event.payload.payment_link.entity);
  return json({ ok: true });
});
