/** FAQ route: questions the owner writes in Shopify as `faq` metaobjects, grouped. */
import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { NotWrittenYet } from '@/features/content/ContentPage';
import { SiteShell } from '@/features/shell/SiteShell';
import { faqs } from '@/server/content';
import { shopifyLive } from '@/server/storefront';

export const metadata: Metadata = { title: 'Questions · Araaha Jewels' };

export default async function FaqPage(): Promise<ReactElement> {
  const items = shopifyLive() ? await faqs().catch(() => []) : [];
  const groups = [...new Set(items.map((item) => item.group))];
  return (
    <SiteShell>
      {items.length ? (
        <div className="ah-content">
          <h1>Questions</h1>
          {groups.map((group) => (
            <section key={group}>
              {groups.length > 1 && <h2>{group}</h2>}
              {items
                .filter((item) => item.group === group)
                .map((item) => (
                  <details key={item.question} className="ah-accordion">
                    <summary>{item.question}</summary>
                    <div
                      className="ah-prose"
                      dangerouslySetInnerHTML={{ __html: item.answer }}
                    />
                  </details>
                ))}
            </section>
          ))}
        </div>
      ) : (
        <NotWrittenYet title="Questions" />
      )}
    </SiteShell>
  );
}
