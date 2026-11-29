/** Presentation layer: introduces the emblem while the first scene initializes. */
'use client';

import { useEffect, useId, useState } from 'react';
import type { ReactElement } from 'react';

const LOGO_INTRO_DURATION_MS = 1_200;
const MAX_LOADING_DURATION_MS = 6_000;

interface LoadingScreenProps {
  readonly isReady: boolean;
  readonly progress: number;
}

/** Fills a jewellery emblem as actual scene initialization advances, with a bounded wait and reduced-motion support. */
export function LoadingScreen({
  isReady,
  progress,
}: LoadingScreenProps): ReactElement {
  const maskId = useId();
  const [hasIntroFinished, setHasIntroFinished] = useState(false);
  const [hasWaitExpired, setHasWaitExpired] = useState(false);
  const isActive = !hasWaitExpired && (!isReady || !hasIntroFinished);

  useEffect((): (() => void) => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const introTimer = window.setTimeout(
      (): void => setHasIntroFinished(true),
      prefersReducedMotion ? 0 : LOGO_INTRO_DURATION_MS,
    );
    const waitTimer = window.setTimeout(
      (): void => setHasWaitExpired(true),
      MAX_LOADING_DURATION_MS,
    );
    return (): void => {
      window.clearTimeout(introTimer);
      window.clearTimeout(waitTimer);
    };
  }, []);

  useEffect((): (() => void) => {
    if (!isActive) return (): void => {};
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return (): void => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isActive]);

  return (
    <div
      className={`brand-intro ${isActive ? '' : 'brand-intro--finished'}`}
      role="status"
      aria-label="Loading Jems N Jewels"
      aria-hidden={!isActive}
    >
      <svg
        className="brand-intro-emblem"
        viewBox="0 0 100 112"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={maskId}>
            <rect
              className="emblem-fill-mask"
              x="0"
              width="100"
              y={112 * (1 - progress)}
              height={112 * progress}
            />
          </clipPath>
        </defs>
        <g
          className="emblem-outline"
          fill="none"
          strokeWidth="2.5"
          strokeLinejoin="round"
        >
          <path d="M27 24 36 12H64L73 24 50 48Z M27 24H73 M36 12 43 24 50 48 57 24 64 12" />
          <path d="M41 44A25 25 0 1 0 60 44 M59 44A25 25 0 1 1 40 44" />
        </g>
        <g
          clipPath={`url(#${maskId})`}
          className="emblem-filled"
          fill="none"
          strokeWidth="3"
          strokeLinejoin="round"
        >
          <path d="M27 24 36 12H64L73 24 50 48Z M27 24H73 M36 12 43 24 50 48 57 24 64 12" />
          <path d="M41 44A25 25 0 1 0 60 44 M59 44A25 25 0 1 1 40 44" />
        </g>
      </svg>
      <noscript>
        <style>{'.brand-intro { display: none; }'}</style>
      </noscript>
    </div>
  );
}
