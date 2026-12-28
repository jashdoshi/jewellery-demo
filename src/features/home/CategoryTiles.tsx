/**
 * Presentation: "Explore by category". Six photos in one row on desktop. On phones, after houseofquadri.com, each
 * photo takes most of the screen's width and the next one peeks in at the edge, so the row reads as swipeable.
 */
import Link from 'next/link';
import type { ReactElement } from 'react';

import { collectionHref } from '@/features/shell/nav';

import { CATEGORY_TILES } from './content';

export function CategoryTiles(): ReactElement {
  return (
    <div className="ah-tiles">
      {CATEGORY_TILES.map((tile): ReactElement => (
        <Link
          key={tile.handle}
          className="ah-tile"
          href={collectionHref(tile.handle)}
        >
          <span className="ah-tile-image">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tile.image} alt={tile.alt} loading="lazy" />
          </span>
          <span className="ah-tile-label">{tile.label}</span>
          <span className="ah-tile-note">{tile.note}</span>
        </Link>
      ))}
    </div>
  );
}
