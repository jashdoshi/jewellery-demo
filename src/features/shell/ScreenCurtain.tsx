/**
 * Presentation: the ivory logo screen. A full page load opens on it; after that it covers each change of page,
 * fading in on the tap and out once the new page is on screen. When it covers is decided in screen-curtain.ts.
 */
'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';

import { wordmark } from './fonts';
import {
  SCREEN_CHANGE_EVENT,
  SCREEN_CURTAIN,
  isCurtained,
  isPlainClick,
  isScreenChange,
  remainingCoverMs,
} from './screen-curtain';

import './screen-curtain.css';

/** `cover` fades in over the old page; `hold` is up at once, for back and forward, where the earlier page shows at once. */
type Phase = 'intro' | 'cover' | 'hold' | 'reveal';

/** The logo's own fade in at the start of the intro, while the screen holds. */
const LOGO_FADE_MS = 300;

const TIMINGS = {
  '--curtain-intro-hold': `${SCREEN_CURTAIN.introHoldMs}ms`,
  '--curtain-intro-fade': `${SCREEN_CURTAIN.introFadeMs}ms`,
  '--curtain-cover-fade': `${SCREEN_CURTAIN.coverFadeMs}ms`,
  '--curtain-reveal-fade': `${SCREEN_CURTAIN.revealFadeMs}ms`,
  '--curtain-logo-fade': `${LOGO_FADE_MS}ms`,
} as CSSProperties;

/** Covers the page for a navigation started in code. Call it just before `router.push`. */
export function startScreenChange(destination: string): void {
  window.dispatchEvent(
    new CustomEvent<string>(SCREEN_CHANGE_EVENT, { detail: destination }),
  );
}

/** The anchor a click landed on, if it was a plain click that opens the link in this tab. */
function linkFromClick(event: MouseEvent): HTMLAnchorElement | null {
  const anchor =
    event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  const isPlain = isPlainClick({
    button: event.button,
    hasModifier:
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey,
    target: anchor.target,
    isDownload: anchor.hasAttribute('download'),
  });
  return isPlain ? anchor : null;
}

function useScreenCurtain(pathname: string): Phase {
  const [phase, setPhase] = useState<Phase>('intro');
  const coverStartedAt = useRef<number | null>(null);
  const failsafe = useRef<number | undefined>(undefined);
  const shownPath = useRef(pathname);

  const reveal = useCallback((): void => {
    window.clearTimeout(failsafe.current);
    coverStartedAt.current = null;
    setPhase('reveal');
  }, []);

  const cover = useCallback(
    (destination: string, current: string, isAtOnce = false): void => {
      if (coverStartedAt.current !== null) return;
      if (!isScreenChange(destination, current)) return;
      coverStartedAt.current = performance.now();
      failsafe.current = window.setTimeout(reveal, SCREEN_CURTAIN.failsafeMs);
      setPhase(isAtOnce ? 'hold' : 'cover');
    },
    [reveal],
  );

  useEffect((): (() => void) => {
    // Capture runs before the link's own handler, which closes any dialog the link sits in.
    function handleClick(event: MouseEvent): void {
      const anchor = linkFromClick(event);
      if (anchor) cover(anchor.href, window.location.href);
    }
    // By popstate the address already shows the page being returned to; compare it with the page on screen.
    function handlePopState(): void {
      const onScreen = new URL(shownPath.current, window.location.origin);
      cover(window.location.href, onScreen.href, true);
    }
    function handleScreenChange(event: Event): void {
      if (event instanceof CustomEvent && typeof event.detail === 'string') {
        cover(event.detail, window.location.href);
      }
    }
    // A page restored from the back-forward cache may have been frozen mid-cover.
    function handlePageShow(event: PageTransitionEvent): void {
      if (event.persisted && coverStartedAt.current !== null) reveal();
    }
    document.addEventListener('click', handleClick, true);
    window.addEventListener('popstate', handlePopState);
    window.addEventListener(SCREEN_CHANGE_EVENT, handleScreenChange);
    window.addEventListener('pageshow', handlePageShow);
    return (): void => {
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener(SCREEN_CHANGE_EVENT, handleScreenChange);
      window.removeEventListener('pageshow', handlePageShow);
      window.clearTimeout(failsafe.current);
    };
  }, [cover, reveal]);

  useEffect((): (() => void) | undefined => {
    shownPath.current = pathname;
    const startedAt = coverStartedAt.current;
    if (startedAt === null) return undefined;
    let frame = 0;
    const timer = window.setTimeout(
      (): void => {
        // Two frames, so the new page has painted under the screen before it lifts.
        frame = requestAnimationFrame((): void => {
          frame = requestAnimationFrame(reveal);
        });
      },
      remainingCoverMs(startedAt, performance.now()),
    );
    return (): void => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [pathname, reveal]);

  return phase;
}

export function ScreenCurtain(): ReactElement | null {
  const pathname = usePathname();
  const phase = useScreenCurtain(pathname);
  if (!isCurtained(pathname)) return null;
  return (
    <div
      className={`ah-curtain ${wordmark.variable}`}
      data-phase={phase}
      style={TIMINGS}
      aria-hidden="true"
    >
      <span className="ah-curtain-logo">
        <span className="ah-curtain-name">araaha</span>
        <span className="ah-curtain-sub">Jewels</span>
      </span>
    </div>
  );
}
