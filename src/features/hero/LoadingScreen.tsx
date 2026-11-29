/** Presentation layer: introduces the wordmark while the first scene initializes. */
'use client';

import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';

const LOGO_INTRO_DURATION_MS = 1_200;
const MAX_LOADING_DURATION_MS = 6_000;

interface LoadingScreenProps {
  readonly isReady: boolean;
}

/** Shows one wordmark animation, with a bounded wait and reduced-motion support. */
export function LoadingScreen({ isReady }: LoadingScreenProps): ReactElement {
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
      <span className="brand-intro-wordmark" aria-hidden="true">
        JEMS <span className="brand-intro-connector">N</span> JEWELS
      </span>
      <noscript>
        <style>{'.brand-intro { display: none; }'}</style>
      </noscript>
    </div>
  );
}
