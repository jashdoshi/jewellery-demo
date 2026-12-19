/** Presentation: the heart that saves a piece to the wishlist. */
'use client';

import type { ReactElement } from 'react';

import { useWishlist } from '@/features/commerce/use-wishlist';

export function WishlistButton({
  handle,
  title,
  withLabel = false,
}: {
  handle: string;
  title: string;
  withLabel?: boolean;
}): ReactElement {
  const { has, toggle } = useWishlist();
  const saved = has(handle);
  return (
    <button
      type="button"
      className={`ah-heart${withLabel ? ' ah-heart--label' : ''}`}
      aria-pressed={saved}
      aria-label={
        withLabel
          ? undefined
          : saved
            ? `Remove ${title} from wishlist`
            : `Save ${title} to wishlist`
      }
      onClick={(event): void => {
        event.preventDefault();
        void toggle(handle);
      }}
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        aria-hidden="true"
        fill={saved ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
      </svg>
      {withLabel && <span>{saved ? 'Saved' : 'Save to wishlist'}</span>}
    </button>
  );
}
