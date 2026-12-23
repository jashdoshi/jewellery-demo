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

export function ShapeTile({ shape }: { shape: Shape }): ReactElement {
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
    >
      {hasPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imageRef}
          src={shapeImage(shape)}
          alt=""
          loading="lazy"
          width={800}
          height={800}
          onError={(): void => setHasPhoto(false)}
        />
      ) : (
        <ShapeIcon shape={shape} />
      )}
      <span>{shape}</span>
    </Link>
  );
}
