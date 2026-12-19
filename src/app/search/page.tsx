/** Search route: /search?q=… with the same filters and sorting as a collection. */
import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { parseListingParams } from '@/features/catalog/listing';
import { SiteShell } from '@/features/shell/SiteShell';
import { CollectionView } from '@/features/shop/CollectionView';
import { findListing } from '@/server/storefront';

export const metadata: Metadata = {
  title: 'Search · Araaha Jewels',
  robots: { index: false },
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SearchPage({
  searchParams,
}: Props): Promise<ReactElement> {
  const params = parseListingParams(await searchParams);
  const listing = await findListing('all', params);
  return (
    <SiteShell>
      <CollectionView
        listing={params.q ? listing : { ...listing, title: 'Search' }}
        nextHref={null}
      />
    </SiteShell>
  );
}
