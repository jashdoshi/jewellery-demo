/** Route: runs the pre-checkout checks and hands back Shopify's checkout URL, or the reasons to fix first. */
import { trackCart } from '@/server/carts';
import { checkoutBlocks } from '@/server/checkout';
import { HttpError, json, route } from '@/server/http';
import { COOKIES, readCartId, readSealed } from '@/server/session';
import { getSettings } from '@/server/settings';
import { CART_ATTRIBUTES, getCart, setAttributes } from '@/server/shopify/cart';

export const POST = route(async () => {
  const id = await readCartId();
  let cart = id ? await getCart(id) : null;
  if (!cart) throw new HttpError(404, 'No bag yet');
  const [settings, verifiedPhone] = await Promise.all([
    getSettings(),
    readSealed(COOKIES.phone),
  ]);
  const blocks = checkoutBlocks(cart, settings, verifiedPhone);
  if (blocks.length) return json({ ok: false, blocks }, { status: 409 });
  if (
    verifiedPhone &&
    cart.attributes[CART_ATTRIBUTES.verifiedPhone] !== verifiedPhone
  )
    cart = await setAttributes(cart, {
      [CART_ATTRIBUTES.verifiedPhone]: verifiedPhone,
    });
  if (cart.email || cart.phone) await trackCart(cart, {});
  return json({ ok: true, checkoutUrl: cart.checkoutUrl });
});
