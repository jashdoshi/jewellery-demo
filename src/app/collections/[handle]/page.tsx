/** Collection route: Shopify collections, plus /collections/gold, /silver and /platinum by metal, and /collections/all. */
import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { parseListingParams } from '@/features/catalog/listing';
import { SiteShell } from '@/features/shell/SiteShell';
import { CollectionView } from '@/features/shop/CollectionView';
import { collectionTitle, findListing } from '@/server/storefront';

type Props = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  return {
    title: `${collectionTitle(handle)} · Araaha Jewels`,
    alternates: { canonical: `/collections/${handle}` },
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: Props): Promise<ReactElement> {
  const { handle } = await params;
  const raw = await searchParams;
  const listing = await findListing(handle, parseListingParams(raw));
  const next = new URLSearchParams(
    Object.entries(raw).flatMap(([key, value]) =>
      typeof value === 'string' ? [[key, value]] : [],
    ),
  );
  if (listing.nextCursor) next.set('after', listing.nextCursor);
  return (
    <SiteShell>
      <CollectionView
        listing={listing}
        collection={handle}
        nextHref={listing.nextCursor ? `/collections/${handle}?${next}` : null}
      />
    </SiteShell>
  );
}
