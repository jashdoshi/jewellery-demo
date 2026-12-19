/** Route: the storefront switches the owner controls: paused orders, the Enquire limit, PAN and OTP rules. */
import { json, route } from '@/server/http';
import { getSettings } from '@/server/settings';

export const GET = route(async () => {
  const settings = await getSettings();
  return json({
    ordersPaused: settings.ordersPaused,
    enquireAbovePaise: settings.enquireAbovePaise,
    panAbovePaise: settings.panAbovePaise,
    requirePhoneOtp: settings.requirePhoneOtp,
    shipping: {
      freeAbovePaise: settings.shipping.freeAbovePaise,
      flatPaise: settings.shipping.flatPaise,
    },
    whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? null,
  });
});
