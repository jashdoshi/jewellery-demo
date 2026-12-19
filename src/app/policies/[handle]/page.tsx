/** Policy route: privacy, refunds, shipping and terms from Shopify (Settings → Policies). */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

import { ContentPage, NotWrittenYet } from '@/features/content/ContentPage';
import { POLICY_TITLES } from '@/features/content/fallback-pages';
import { SiteShell } from '@/features/shell/SiteShell';
import { policy, POLICY_HANDLES } from '@/server/content';
import { shopifyLive } from '@/server/storefront';

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  return { title: `${POLICY_TITLES[handle] ?? 'Policy'} · Araaha Jewels` };
}

export default async function PolicyPage({
  params,
}: Props): Promise<ReactElement> {
  const { handle } = await params;
  if (!(handle in POLICY_HANDLES)) notFound();
  const found = shopifyLive()
    ? await policy(handle as keyof typeof POLICY_HANDLES).catch(() => null)
    : null;
  return (
    <SiteShell>
      {found ? (
        <ContentPage title={found.title} html={found.body} />
      ) : (
        <NotWrittenYet title={POLICY_TITLES[handle]} />
      )}
    </SiteShell>
  );
}
