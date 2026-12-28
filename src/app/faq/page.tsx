/** FAQ route: questions the owner writes in Shopify as `faq` metaobjects, grouped; stand-ins until she does. */
import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { FaqList } from '@/features/content/FaqList';
import { faqsOrFallback, fromShopify } from '@/features/content/faqs';
import { SiteShell } from '@/features/shell/SiteShell';
import { faqs } from '@/server/content';
import { shopifyLive } from '@/server/storefront';

export const metadata: Metadata = { title: 'Questions · Araaha Jewels' };

export default async function FaqPage(): Promise<ReactElement> {
  const owned = shopifyLive() ? await faqs().catch(() => []) : [];
  return (
    <SiteShell>
      <div className="ah-content">
        <h1>Questions</h1>
        <FaqList items={faqsOrFallback(owned.map(fromShopify))} isGrouped />
      </div>
    </SiteShell>
  );
}
