/**
 * Domain: the arithmetic behind the homepage's drifting shape row on phones: it moves on its own and loops.
 * Pure, so it is tested without a browser.
 */

export const SHAPE_DRIFT = {
  /** Pixels a second: slow enough to read each label as it passes. */
  pxPerSecond: 26,
  /** After the shopper touches or swipes the row, it waits this long before drifting again. */
  resumeAfterMs: 3_000,
  /** A longer gap between frames (a stall, a tab coming back) moves no further than this, so the row never jumps. */
  maxFrameMs: 50,
} as const;

/**
 * Wraps a scroll position into one lap of a row whose items are repeated once: at `loopWidth` the copy sits exactly
 * where the original started, so jumping back by that much is invisible.
 *
 * @param position - the scroll position, in px
 * @param loopWidth - the distance from the first item to its copy, in px; 0 or less leaves the position as it is
 */
export function wrapPosition(position: number, loopWidth: number): number {
  if (loopWidth <= 0) return position;
  return ((position % loopWidth) + loopWidth) % loopWidth;
}

/**
 * Where the drifting row is after one frame.
 *
 * @example driftPosition(0, 1_000, 900) // 26: one second at SHAPE_DRIFT.pxPerSecond
 */
export function driftPosition(
  position: number,
  elapsedMs: number,
  loopWidth: number,
): number {
  const step =
    (SHAPE_DRIFT.pxPerSecond *
      Math.min(Math.max(elapsedMs, 0), SHAPE_DRIFT.maxFrameMs)) /
    1_000;
  return wrapPosition(position + step, loopWidth);
}
