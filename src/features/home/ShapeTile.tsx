/** Presentation: one "Shop by shape" tile. Shows the stone's photograph, and falls back to the line drawing while that photograph is missing. */
'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';

import type { Shape } from './content';
import { ShapeIcon } from './Shapes';

/** Photographs live at public/images/shapes/<shape>.webp, e.g. round.webp. */
const shapeImage = (shape: Shape): string =>
  `/images/shapes/${shape.toLowerCase()}.webp`;

/**
 * @param isCopy - the second run of a looping row: hidden from screen readers and skipped by Tab, since it repeats
 *   the first
 */
export function ShapeTile({
  shape,
  isCopy = false,
}: {
  shape: Shape;
  isCopy?: boolean;
}): ReactElement {
  const [hasPhoto, setHasPhoto] = useState(true);
  const imageRef = useRef<HTMLImageElement>(null);

  // A server-rendered image can fail before hydration, when onError is not yet attached.
  useEffect((): void => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth === 0) setHasPhoto(false);
  }, []);

  return (
    <Link
      className={hasPhoto ? 'ah-shape ah-shape--photo' : 'ah-shape'}
      href={`/collections/all?shape=${shape.toLowerCase()}`}
      {...(isCopy && {
        'aria-hidden': true,
        tabIndex: -1,
        'data-copy': '',
      })}
    >
      {hasPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imageRef}
          src={shapeImage(shape)}
          alt=""
          loading="lazy"
          width={400}
          height={400}
          onError={(): void => setHasPhoto(false)}
        />
      ) : (
        <ShapeIcon shape={shape} />
      )}
      <span>{shape}</span>
    </Link>
  );
}
