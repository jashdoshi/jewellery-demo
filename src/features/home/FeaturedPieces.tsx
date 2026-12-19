/** Presentation: "Find your piece", the first four pieces with their live prices. */
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';

import { api } from '@/features/commerce/api';
import type { ProductCard } from '@/features/catalog/listing';
import { ProductTile } from '@/features/shop/ProductTile';

export function FeaturedPieces(): ReactElement {
  const [pieces, setPieces] = useState<{
    products: ProductCard[];
    sample: boolean;
  } | null>(null);

  useEffect((): void => {
    void api<{ products: ProductCard[]; sample: boolean }>(
      '/api/products?first=4',
    ).then((result) => setPieces(result.data));
  }, []);

  return (
    <section className="ah-section" aria-labelledby="ah-pieces-title">
      <div className="ah-section-head">
        <h2 id="ah-pieces-title">Find your piece</h2>
        <Link className="ah-link" href="/collections/all">
          View all
        </Link>
      </div>
      <div className="ah-pieces">
        {pieces
          ? pieces.products.map((product): ReactElement => (
              <ProductTile key={product.handle} product={product} />
            ))
          : Array.from({ length: 4 }, (_, index): ReactElement => (
              <span
                key={index}
                className="ah-tile-placeholder"
                aria-hidden="true"
              />
            ))}
      </div>
      {pieces?.sample && (
        <p className="ah-note">
          Sample pieces at illustrative rates. The first collection is still
          being finalised.
        </p>
      )}
    </section>
  );
}
