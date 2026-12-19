/** Presentation: one product in a grid. Price, availability and the wishlist heart; sold-out and Enquire pieces say so. */
import Link from 'next/link';
import type { ReactElement } from 'react';

import type { ProductCard } from '@/features/catalog/listing';
import { rupees } from '@/features/shell/format';

import { WishlistButton } from './WishlistButton';

/** `priority` loads the first row eagerly; it is usually the largest image on the page. */
export function ProductTile({
  product,
  priority = false,
}: {
  product: ProductCard;
  priority?: boolean;
}): ReactElement {
  const status = product.soldOut
    ? 'Sold out'
    : product.enquire
      ? 'Enquire to order'
      : null;
  return (
    <article className="ah-product-tile">
      <Link
        href={`/products/${product.handle}`}
        className="ah-product-tile-link"
      >
        <span className="ah-product-tile-image">
          {product.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.image.url}
              alt={product.image.altText ?? product.title}
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : undefined}
            />
          )}
          {product.hoverImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="ah-product-tile-hover"
              src={product.hoverImage.url}
              alt=""
              loading="lazy"
            />
          )}
          {status && <span className="ah-product-tile-status">{status}</span>}
        </span>
        <span className="ah-product-tile-name">{product.title}</span>
        {product.meta && (
          <span className="ah-product-tile-meta">{product.meta}</span>
        )}
        <span className="ah-product-tile-price">
          {`${product.fromPrice ? 'From ' : ''}${rupees(product.pricePaise)}`}
        </span>
      </Link>
      <WishlistButton handle={product.handle} title={product.title} />
    </article>
  );
}
