/** Page route: pages the owner writes in Shopify (Online Store → Pages), with short fallbacks until she does. */
import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { ContentPage, NotWrittenYet } from '@/features/content/ContentPage';
import { FALLBACK_PAGES } from '@/features/content/fallback-pages';
import { OurStory } from '@/features/content/OurStory';
import { titleCase } from '@/features/catalog/listing';
import { SiteShell } from '@/features/shell/SiteShell';
import { page } from '@/server/content';
import { shopifyLive } from '@/server/storefront';

type Props = { params: Promise<{ handle: string }> };

async function load(
  handle: string,
): Promise<{ title: string; html?: string } | null> {
  if (!shopifyLive()) return null;
  const found = await page(handle).catch(() => null);
  return found ? { title: found.title, html: found.body } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const found = await load(handle);
  return {
    title: `${found?.title ?? FALLBACK_PAGES[handle]?.title ?? titleCase(handle)} · Araaha Jewels`,
  };
}

export default async function Page({ params }: Props): Promise<ReactElement> {
  const { handle } = await params;
  const found = await load(handle);
  const fallback = FALLBACK_PAGES[handle];
  return (
    <SiteShell>
      {found ? (
        <ContentPage title={found.title} html={found.html} />
      ) : handle === 'our-story' ? (
        <OurStory />
      ) : fallback ? (
        <ContentPage title={fallback.title}>
          {fallback.sections.map((section, index) => (
            <section key={index}>
              {section.heading && <h2>{section.heading}</h2>}
              <p>{section.body}</p>
            </section>
          ))}
        </ContentPage>
      ) : (
        <NotWrittenYet title={titleCase(handle)} />
      )}
    </SiteShell>
  );
}
