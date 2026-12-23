/** Presentation: a collection, metal, category or search page: title, controls, the grid with its films, and an honest empty state. */
import Link from 'next/link';
import { Suspense } from 'react';
import type { ReactElement } from 'react';

import type { ListingResult } from '@/features/catalog/listing';

import { FilmTile } from './FilmTile';
import { FilterBar } from './FilterBar';
import { ProductTile } from './ProductTile';
import { layoutGrid } from './film-layout';
import { CLOSING_FILM, filmsFor } from './films';

/** The first row, which loads at once. */
const PRIORITY_TILES = 4;

/** `collection` adds films that lead to other pages; leave it out, as search does, for products only. */
export function CollectionView({
  listing,
  nextHref,
  collection,
}: {
  listing: ListingResult;
  nextHref: string | null;
  collection?: string;
}): ReactElement {
  const { products } = listing;
  const cells = layoutGrid(
    products.length,
    collection ? filmsFor(collection) : [],
    collection ? CLOSING_FILM : null,
  );
  return (
    <div className="ah-collection">
      <header className="ah-collection-head">
        <h1>{listing.title}</h1>
        {listing.description && (
          <p className="ah-muted">{listing.description}</p>
        )}
      </header>
      {(products.length > 0 || Object.keys(listing.facets).length > 0) && (
        <Suspense>
          <FilterBar facets={listing.facets} count={products.length} />
        </Suspense>
      )}
      {!products.length && (
        <div className="ah-empty">
          <p>Nothing here yet. New pieces are added every week.</p>
          <Link className="ah-link" href="/collections/all">
            See all jewellery
          </Link>
        </div>
      )}
      <div className="ah-grid">
        {cells.map((cell): ReactElement =>
          cell.kind === 'film' ? (
            <FilmTile
              key={cell.film.href}
              film={cell.film}
              shape={cell.shape}
              side={cell.side}
            />
          ) : (
            <ProductTile
              key={products[cell.index].handle}
              product={products[cell.index]}
              priority={cell.index < PRIORITY_TILES}
            />
          ),
        )}
      </div>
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
