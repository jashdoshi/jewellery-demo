/**
 * Domain: the choreography of the add-to-bag moment. The piece lifts off the product page, arcs into a crimson
 * Araaha box, the lid drops on, the box gives a small shake and flies to the bag in the header.
 * Pure geometry and timings only, so the path is tested without a browser; BagFlight.tsx plays it.
 */

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** A type alias, not an interface, so it can be passed straight to element.animate() as a Keyframe. */
export type TransformFrame = {
  readonly offset: number;
  readonly transform: string;
};

/** Start time and length of each step, in milliseconds from the click. Steps overlap so it reads as one motion. */
export const FLIGHT_TIMELINE = {
  veilIn: { delay: 0, duration: 300 },
  boxRise: { delay: 0, duration: 520 },
  // The piece rides inside the box, so it waits until the box has stopped rising.
  pieceArc: { delay: 520, duration: 1_000 },
  lidDrop: { delay: 1_560, duration: 420 },
  shake: { delay: 2_020, duration: 620 },
  flyToBag: { delay: 2_720, duration: 520 },
  veilOut: { delay: 2_920, duration: 400 },
  bagPulse: { delay: 3_240, duration: 360 },
} as const;

export const FLIGHT_SHAPE = {
  /** Width the piece shrinks to as it drops in, as a share of the box width. */
  landedShare: 0.55,
  /** How far above the higher of the start and the box mouth the arc peaks, in px. */
  arcLiftPx: 90,
  /** How far the arc's peak sits along the way from the start to the box (0 at the start, 1 over the box). */
  arcPeakAlong: 0.62,
  /** Tilt at the top of the arc, as if the piece is tossed. */
  arcTiltDeg: -14,
  /** How far below the box mouth the piece settles, so the front of the box hides it, in px. */
  sinkPx: 14,
  /** The box shrinks to this scale as it reaches the bag icon. */
  bagScale: 0.12,
  /** A source too small to see (for example, a lazy image not yet laid out) is skipped. */
  minSourcePx: 8,
  /**
   * The piece lifts off no larger than this share of the screen's shorter side. On a phone the gallery photo is
   * full width, and flown at that size it reads as a grey slab sweeping the screen rather than a piece of jewellery.
   */
  maxStartShare: 0.5,
  /** The piece starts at least this far inside the screen edge, so it is always seen whole. */
  edgeMarginPx: 16,
} as const;

const mix = (from: number, to: number, along: number): number =>
  from + (to - from) * along;

/** The centre point of a rectangle. */
export function centreOf(rect: Rect): Point {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

/**
 * Where the piece lifts off: the photo's own spot, shrunk to at most FLIGHT_SHAPE.maxStartShare of the screen's
 * shorter side (aspect kept, centre kept) and moved wholly on screen. A photo scrolled out of view lifts off from
 * the nearest edge.
 *
 * @example liftOffRect({ x: 0, y: -600, width: 390, height: 390 }, 390, 844) // { x: 97.5, y: 16, width: 195, height: 195 }
 */
export function liftOffRect(
  rect: Rect,
  viewportWidth: number,
  viewportHeight: number,
): Rect {
  const maxSide =
    Math.min(viewportWidth, viewportHeight) * FLIGHT_SHAPE.maxStartShare;
  const shrink = Math.min(1, maxSide / Math.max(rect.width, rect.height));
  const width = rect.width * shrink;
  const height = rect.height * shrink;
  const centre = centreOf(rect);
  const place = (middle: number, size: number, limit: number): number =>
    Math.min(
      Math.max(middle - size / 2, FLIGHT_SHAPE.edgeMarginPx),
      limit - size - FLIGHT_SHAPE.edgeMarginPx,
    );
  return {
    x: place(centre.x, width, viewportWidth),
    y: place(centre.y, height, viewportHeight),
    width,
    height,
  };
}

/** True when the source is laid out large enough to fly; otherwise the box plays without a piece. */
export function isFlyable(rect: Rect): boolean {
  return (
    rect.width >= FLIGHT_SHAPE.minSourcePx &&
    rect.height >= FLIGHT_SHAPE.minSourcePx
  );
}

const frame = (
  offset: number,
  x: number,
  y: number,
  scale: number,
  rotate: number,
): TransformFrame => ({
  offset,
  transform: `translate(${x}px, ${y}px) scale(${scale}) rotate(${rotate}deg)`,
});

/**
 * The piece's path, in the box's own coordinates (the box's top-left corner is 0,0), for an element of the
 * source's size placed at 0,0 with its transform origin at its centre.
 *
 * @param source - where the photo sits, relative to the box
 * @param boxWidth - the box's width; the piece lands at FLIGHT_SHAPE.landedShare of it
 * @returns three frames: lift-off, the top of the arc (tilted), and settled inside the box
 */
export function arcFrames(source: Rect, boxWidth: number): TransformFrame[] {
  const start = centreOf(source);
  const mouth: Point = { x: boxWidth / 2, y: 0 };
  const landedScale = (boxWidth * FLIGHT_SHAPE.landedShare) / source.width;
  const landedHeight = source.height * landedScale;
  const peak: Point = {
    x: mix(start.x, mouth.x, FLIGHT_SHAPE.arcPeakAlong),
    y: Math.min(source.y, mouth.y - landedHeight) - FLIGHT_SHAPE.arcLiftPx,
  };
  const settled: Point = {
    x: mouth.x,
    y: mouth.y + FLIGHT_SHAPE.sinkPx + landedHeight / 2,
  };
  // The element sits at 0,0 with its centre at (width/2, height/2), so each point is shifted by that much.
  const shiftX = source.width / 2;
  const shiftY = source.height / 2;
  return [
    frame(0, start.x - shiftX, start.y - shiftY, 1, 0),
    frame(
      0.55,
      peak.x - shiftX,
      peak.y - shiftY,
      landedScale * 1.15,
      FLIGHT_SHAPE.arcTiltDeg,
    ),
    frame(1, settled.x - shiftX, settled.y - shiftY, landedScale, 0),
  ];
}

/** The box's last move: from where it rests to the bag icon, shrinking on the way. */
export function flyToBagFrames(box: Rect, bag: Rect): TransformFrame[] {
  const from = centreOf(box);
  const to = centreOf(bag);
  return [
    { offset: 0, transform: 'translate(0px, 0px) scale(1)' },
    {
      offset: 1,
      transform: `translate(${to.x - from.x}px, ${to.y - from.y}px) scale(${FLIGHT_SHAPE.bagScale})`,
    },
  ];
}
