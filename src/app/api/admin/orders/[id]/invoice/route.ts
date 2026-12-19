/** Route: GST tax invoice PDF for an order (numeric Shopify order id). */
import { requireAdmin } from '@/server/admin-auth';
import { route } from '@/server/http';
import { invoicePdf } from '@/server/orders/documents';
import { getOrder } from '@/server/shopify/orders';

export const GET = route(
  async (
    _request: Request,
    context: RouteContext<'/api/admin/orders/[id]/invoice'>,
  ) => {
    await requireAdmin();
    const order = await getOrder((await context.params).id);
    return new Response(Buffer.from(await invoicePdf(order)), {
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': `inline; filename="invoice-${order.name.replace('#', '')}.pdf"`,
      },
    });
  },
);
