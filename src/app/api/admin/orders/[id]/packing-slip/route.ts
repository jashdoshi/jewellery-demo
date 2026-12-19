/** Route: packing slip PDF for an order. */
import { requireAdmin } from '@/server/admin-auth';
import { route } from '@/server/http';
import { packingSlipPdf } from '@/server/orders/documents';
import { getOrder } from '@/server/shopify/orders';

export const GET = route(
  async (
    _request: Request,
    context: RouteContext<'/api/admin/orders/[id]/packing-slip'>,
  ) => {
    await requireAdmin();
    const order = await getOrder((await context.params).id);
    return new Response(Buffer.from(await packingSlipPdf(order)), {
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': `inline; filename="packing-slip-${order.name.replace('#', '')}.pdf"`,
      },
    });
  },
);
