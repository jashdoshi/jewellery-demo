/** Route: one product with its live price breakup per variant and its Buy / Enquire / sold-out state. */
import { HttpError, json, route } from '@/server/http';
import { findProduct } from '@/server/storefront';

export const GET = route(
  async (
    _request: Request,
    context: RouteContext<'/api/products/[handle]'>,
  ) => {
    const { handle } = await context.params;
    const product = await findProduct(handle);
    if (!product) throw new HttpError(404, 'Product not found');
    return json(product);
  },
);
