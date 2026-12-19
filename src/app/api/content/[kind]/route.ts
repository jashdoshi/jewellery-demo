/** Route: owner-edited content from Shopify: /api/content/home, /faq, /page?handle=, /policy?handle=, /pages. */
import {
  faqs,
  homepageContent,
  page,
  pages,
  policy,
  POLICY_HANDLES,
} from '@/server/content';
import { HttpError, json, route } from '@/server/http';

export const GET = route(
  async (request: Request, context: RouteContext<'/api/content/[kind]'>) => {
    const { kind } = await context.params;
    const handle = new URL(request.url).searchParams.get('handle') ?? '';
    switch (kind) {
      case 'home':
        return json(await homepageContent());
      case 'faq':
        return json(await faqs());
      case 'pages':
        return json(await pages());
      case 'page': {
        const found = await page(handle);
        if (!found) throw new HttpError(404, 'Page not found');
        return json(found);
      }
      case 'policy': {
        if (!(handle in POLICY_HANDLES))
          throw new HttpError(404, 'Policy not found');
        const found = await policy(handle as keyof typeof POLICY_HANDLES);
        if (!found) throw new HttpError(404, 'Policy not written yet');
        return json(found);
      }
      default:
        throw new HttpError(404, 'Unknown content');
    }
  },
);
