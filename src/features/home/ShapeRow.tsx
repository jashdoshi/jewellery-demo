/**
 * Presentation: the "Shop by shape" row. On desktop, ten shapes in a still row. On phones it drifts sideways on its
 * own and loops, pausing while the shopper touches or swipes it (see scroll-row.ts). It stays still with reduced
 * motion, and while it is off screen.
 */
'use client';

import { useEffect, useRef } from 'react';
import type { ReactElement, RefObject } from 'react';

import { PHONE_MEDIA } from '@/features/shell/media';

import type { Shape } from './content';
import { SHAPE_DRIFT, driftPosition, wrapPosition } from './scroll-row';
import { ShapeTile } from './ShapeTile';

export function ShapeRow({
  shapes,
}: {
  shapes: readonly Shape[];
}): ReactElement {
  const rowRef = useRef<HTMLDivElement>(null);
  useShapeDrift(rowRef);
  return (
    <div ref={rowRef} className="ah-shapes">
      {shapes.map((shape): ReactElement => (
        <ShapeTile key={shape} shape={shape} />
      ))}
      {/* The row again, shown on phones only, so the drift loops without a gap. Hidden from screen readers. */}
      {shapes.map((shape): ReactElement => (
        <ShapeTile key={`${shape}-copy`} shape={shape} isCopy />
      ))}
    </div>
  );
}

/** Drifts the row by setting its scroll position each frame, so a swipe still works as normal scrolling. */
function useShapeDrift(rowRef: RefObject<HTMLDivElement | null>): void {
  useEffect((): (() => void) | undefined => {
    const row = rowRef.current;
    if (!row) return undefined;
    const phone = matchMedia(PHONE_MEDIA);
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let lastFrameAt = 0;
    // Kept as a float: browsers round scrollLeft, which would stall a slow drift if it were read back each frame.
    let position = row.scrollLeft;
    let pausedUntil = 0;
    let isVisible = false;

    function loopWidth(): number {
      const first = row?.firstElementChild;
      const copy = row?.querySelector('[data-copy]');
      return first instanceof HTMLElement && copy instanceof HTMLElement
        ? copy.offsetLeft - first.offsetLeft
        : 0;
    }
    function tick(now: number): void {
      frame = 0;
      if (now >= pausedUntil && row) {
        position = driftPosition(
          position,
          lastFrameAt ? now - lastFrameAt : 0,
          loopWidth(),
        );
        row.scrollLeft = position;
      }
      lastFrameAt = now;
      schedule();
    }
    function schedule(): void {
      if (!frame && isVisible && phone.matches && !calm.matches)
        frame = requestAnimationFrame(tick);
    }
    function stop(): void {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrameAt = 0;
    }
    function handleTouch(): void {
      pausedUntil = performance.now() + SHAPE_DRIFT.resumeAfterMs;
    }
    function handleScroll(): void {
      // Only the shopper's own scrolling is followed here; the drift sets the position itself.
      if (!row || performance.now() >= pausedUntil) return;
      pausedUntil = performance.now() + SHAPE_DRIFT.resumeAfterMs;
      const width = loopWidth();
      if (width > 0 && row.scrollLeft >= width)
        row.scrollLeft = wrapPosition(row.scrollLeft, width);
      position = row.scrollLeft;
    }
    function handleMediaChange(): void {
      stop();
      schedule();
    }

    const observer = new IntersectionObserver(([entry]): void => {
      isVisible = entry?.isIntersecting ?? false;
      if (isVisible) schedule();
      else stop();
    });
    observer.observe(row);
    row.addEventListener('pointerdown', handleTouch, { passive: true });
    row.addEventListener('touchstart', handleTouch, { passive: true });
    row.addEventListener('wheel', handleTouch, { passive: true });
    row.addEventListener('scroll', handleScroll, { passive: true });
    phone.addEventListener('change', handleMediaChange);
    calm.addEventListener('change', handleMediaChange);
    return (): void => {
      stop();
      observer.disconnect();
      row.removeEventListener('pointerdown', handleTouch);
      row.removeEventListener('touchstart', handleTouch);
      row.removeEventListener('wheel', handleTouch);
      row.removeEventListener('scroll', handleScroll);
      phone.removeEventListener('change', handleMediaChange);
      calm.removeEventListener('change', handleMediaChange);
    };
  }, [rowRef]);
}
