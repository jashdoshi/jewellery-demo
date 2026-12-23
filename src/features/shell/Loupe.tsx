/** Presentation: the giant footer wordmark and, on desktop, the jeweller's loupe that reads what is engraved in it. Decoration only: everything it says is also on the story page. */
'use client';

import { useEffect, useRef } from 'react';
import type { PointerEvent, ReactElement } from 'react';

import {
  ENGRAVED_MARKS,
  MARK_LAYOUT,
  MICRO_LINES,
  RESTING_MARK,
  WORDMARK,
} from './wordmark';
import type { EngravedMark } from './wordmark';

const LOUPE = {
  /** Only with a mouse or trackpad. footer.css hides it everywhere else with the same query. */
  desktop: '(hover: hover) and (pointer: fine)',
  /** How much of the drawing the glass shows across: one stem and its edges, on every screen. */
  seen: 50,
  /** Share of the remaining distance covered each frame at 60 Hz: following, and the first slow glide. */
  follow: 0.22,
  glide: 0.035,
  /** Width of the gold rim outside the glass, in px, as drawn by .ah-loupe::after in footer.css. */
  rim: 11,
  frameMs: 1_000 / 60,
} as const;

interface Point {
  x: number;
  y: number;
}

/** The letters, stretched to one exact width so the plain and magnified copies always line up. */
function Letters({ fill }: { fill: string }): ReactElement {
  return (
    <text
      className="ah-wordmark-letters"
      x={WORDMARK.left}
      y={WORDMARK.baseline}
      fontSize={WORDMARK.fontSize}
      textLength={WORDMARK.width - 2 * WORDMARK.left}
      lengthAdjust="spacingAndGlyphs"
      fill={fill}
    >
      araaha
    </text>
  );
}

/** Rows of tiny text, repeated across the letters like the microprint on a banknote. */
function MicroPrint(): ReactElement {
  const { tile, row, size } = MICRO_LINES;
  return (
    <pattern
      id="ah-microprint"
      width={tile}
      height={row * MICRO_LINES.text.length}
      patternUnits="userSpaceOnUse"
    >
      {MICRO_LINES.text.flatMap((line, index): ReactElement[] =>
        // Each row starts further left than the last, and is drawn twice so it wraps.
        [0, tile].map((shift): ReactElement => (
          <text
            key={`${line}-${shift}`}
            className="ah-microprint"
            x={shift - index * MICRO_LINES.stagger}
            y={row * index + size}
            fontSize={size}
            textLength={tile - 2}
          >
            {line}
          </text>
        )),
      )}
    </pattern>
  );
}

/** One engraving, ruled above and below, on a clear patch of its letter's stem. */
function Mark({ mark }: { mark: EngravedMark }): ReactElement {
  const { y, width, leading, margin } = MARK_LAYOUT;
  const heights = mark.lines.map((item): number => item.size * leading);
  const total = heights.reduce((sum, height): number => sum + height, 0);
  const half = total / 2 + margin;
  return (
    <g className="ah-engraved-mark" transform={`translate(${mark.x} ${y})`}>
      <rect x={-width / 2} y={-half} width={width} height={2 * half} />
      <path
        d={`M${-width / 2 + 3} ${-half}h${width - 6}M${-width / 2 + 3} ${half}h${width - 6}`}
      />
      {mark.lines.map((item, index): ReactElement => {
        const above = heights
          .slice(0, index)
          .reduce((sum, height): number => sum + height, 0);
        return (
          <text
            key={item.text}
            y={above - total / 2 + heights[index] / 2}
            dy="0.34em"
            fontSize={item.size}
          >
            {item.text}
          </text>
        );
      })}
    </g>
  );
}

export function Loupe(): ReactElement {
  const fieldRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef<SVGSVGElement>(null);
  const loupeRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<SVGSVGElement>(null);
  const moveRef = useRef<(to: Point) => void>(() => {});

  useEffect((): (() => void) | undefined => {
    const field = fieldRef.current;
    const loupe = loupeRef.current;
    const drawing = drawingRef.current;
    const view = viewRef.current;
    if (!field || !loupe || !drawing || !view) return undefined;
    if (!matchMedia(LOUPE.desktop).matches) return undefined;
    const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Kept as shares of the drawing, so a resize keeps the loupe over the same letter.
    const goal: Point = {
      x: RESTING_MARK.x / WORDMARK.width,
      y: MARK_LAYOUT.y / WORDMARK.height,
    };
    const at: Point = { ...goal, x: isStill ? goal.x : -0.2 };
    let pace: number = LOUPE.glide;
    let frame = 0;
    let previous = 0;
    let isAwake = isStill;

    function place(): void {
      if (!field || !loupe || !drawing || !view) return;
      const x = at.x * WORDMARK.width;
      const y = at.y * WORDMARK.height;
      // The drawing starts below the field's top padding.
      const above = field.clientHeight - drawing.clientHeight;
      loupe.style.transform = `translate(${at.x * drawing.clientWidth}px, ${above + at.y * drawing.clientHeight}px) translate(-50%, -50%)`;
      view.setAttribute(
        'viewBox',
        `${x - LOUPE.seen / 2} ${y - LOUPE.seen / 2} ${LOUPE.seen} ${LOUPE.seen}`,
      );
    }

    function step(now: number): void {
      const frames = previous ? (now - previous) / LOUPE.frameMs : 1;
      previous = now;
      const share = isStill ? 1 : 1 - (1 - pace) ** Math.min(frames, 6);
      at.x += (goal.x - at.x) * share;
      at.y += (goal.y - at.y) * share;
      const isThere = Math.hypot(goal.x - at.x, goal.y - at.y) < 0.0005;
      place();
      frame = isThere ? 0 : requestAnimationFrame(step);
      if (isThere) previous = 0;
    }

    /** The highest the loupe may sit, as a share of the drawing: its rim stays below the field's top edge, so it never covers the links above. */
    function highest(): number {
      if (!field || !loupe || !drawing) return 0;
      const above = field.clientHeight - drawing.clientHeight;
      const reach = loupe.offsetHeight / 2 + LOUPE.rim;
      return (reach - above) / drawing.clientHeight;
    }

    moveRef.current = (to: Point): void => {
      isAwake = true;
      pace = LOUPE.follow;
      goal.x = Math.min(1, Math.max(0, to.x));
      goal.y = Math.min(1, Math.max(highest(), to.y));
      if (!frame) frame = requestAnimationFrame(step);
    };

    const resizing = new ResizeObserver(place);
    resizing.observe(field);
    // It glides in once, the first time the wordmark is seen, which shows that it moves.
    const seeing = new IntersectionObserver(
      (entries): void => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seeing.disconnect();
        if (!isAwake) frame = requestAnimationFrame(step);
      },
      { threshold: 0.4 },
    );
    seeing.observe(field);
    return (): void => {
      cancelAnimationFrame(frame);
      resizing.disconnect();
      seeing.disconnect();
    };
  }, []);

  function handleMove(event: PointerEvent<HTMLElement>): void {
    if (event.pointerType === 'touch') return;
    const box = drawingRef.current?.getBoundingClientRect();
    if (!box) return;
    moveRef.current({
      x: (event.clientX - box.left) / box.width,
      y: (event.clientY - box.top) / box.height,
    });
  }

  return (
    <div
      ref={fieldRef}
      className="ah-wordmark"
      aria-hidden="true"
      onPointerMove={handleMove}
    >
      <svg
        ref={drawingRef}
        viewBox={`0 0 ${WORDMARK.width} ${WORDMARK.height}`}
      >
        <Letters fill="var(--deep-relief)" />
      </svg>
      <div ref={loupeRef} className="ah-loupe">
        <svg
          ref={viewRef}
          className="ah-loupe-view"
          viewBox={`0 0 ${WORDMARK.width} ${WORDMARK.width}`}
        >
          <defs>
            <MicroPrint />
          </defs>
          <Letters fill="var(--deep-lit)" />
          <Letters fill="url(#ah-microprint)" />
          {ENGRAVED_MARKS.map((mark): ReactElement => (
            <Mark key={mark.x} mark={mark} />
          ))}
        </svg>
      </div>
    </div>
  );
}
