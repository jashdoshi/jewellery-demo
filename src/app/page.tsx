/** Landing route: the Araaha Jewels homepage. The original emerald story stays in src/features/hero. */
import type { ReactElement } from 'react';

import { faqsOrFallback, fromShopify } from '@/features/content/faqs';
import { Home } from '@/features/home';
import { faqs } from '@/server/content';
import { shopifyLive } from '@/server/storefront';

/** Renders the Araaha Jewels homepage, with the owner's questions when she has written them in Shopify. */
export default async function HomePage(): Promise<ReactElement> {
  const owned = shopifyLive() ? await faqs().catch(() => []) : [];
  return <Home faqs={faqsOrFallback(owned.map(fromShopify))} />;
}
