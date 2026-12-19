/** Presentation: a collection, metal, category or search page: title, filters, the grid and an honest empty state. */
import Link from 'next/link';
import { Suspense } from 'react';
import type { ReactElement } from 'react';

import type { ListingResult } from '@/features/catalog/listing';

import { FilterBar } from './FilterBar';
import { ProductTile } from './ProductTile';

export function CollectionView({
  listing,
  nextHref,
}: {
  listing: ListingResult;
  nextHref: string | null;
}): ReactElement {
  return (
    <div className="ah-collection">
      <header className="ah-collection-head">
        <h1>{listing.title}</h1>
        {listing.description && (
          <p className="ah-muted">{listing.description}</p>
        )}
      </header>
      <Suspense>
        <FilterBar facets={listing.facets} count={listing.products.length} />
      </Suspense>
      {listing.products.length ? (
        <div className="ah-grid">
          {listing.products.map((product, index): ReactElement => (
            <ProductTile
              key={product.handle}
              product={product}
              priority={index < 4}
            />
          ))}
        </div>
      ) : (
        <div className="ah-empty">
          <p>Nothing here yet. New pieces are added every week.</p>
          <Link className="ah-link" href="/collections/all">
            See all jewellery
          </Link>
        </div>
      )}
      {nextHref && (
        <div className="ah-center">
          <Link className="ah-button ah-button--quiet" href={nextHref}>
            Show more
          </Link>
        </div>
      )}
      {listing.sample && (
        <p className="ah-note">
          Sample pieces at illustrative rates. The first collection is still
          being finalised.
        </p>
      )}
    </div>
  );
}
