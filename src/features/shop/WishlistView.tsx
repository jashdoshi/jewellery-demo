/** Presentation: the saved pieces. */
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';

import { api } from '@/features/commerce/api';
import { useWishlist } from '@/features/commerce/use-wishlist';
import type { ProductCard } from '@/features/catalog/listing';

import { ProductTile } from './ProductTile';

export function WishlistView(): ReactElement {
  const { handles } = useWishlist();
  const [cards, setCards] = useState<readonly ProductCard[] | null>(null);
  const key = handles.join(',');

  useEffect((): void => {
    if (!key) {
      void Promise.resolve().then(() => setCards([]));
      return;
    }
    void api<{ products: ProductCard[] }>(
      `/api/products?handles=${encodeURIComponent(key)}`,
    ).then((result) => setCards(result.data?.products ?? []));
  }, [key]);

  return (
    <div className="ah-collection">
      <header className="ah-collection-head">
        <h1>Wishlist</h1>
      </header>
      {cards === null ? null : cards.length ? (
        <div className="ah-grid">
          {cards.map((card) => (
            <ProductTile key={card.handle} product={card} />
          ))}
        </div>
      ) : (
        <div className="ah-empty">
          <p>Tap the heart on any piece to keep it here.</p>
          <Link className="ah-link" href="/collections/all">
            See all jewellery
          </Link>
        </div>
      )}
    </div>
  );
}
