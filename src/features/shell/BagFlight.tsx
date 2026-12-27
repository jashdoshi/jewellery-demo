/**
 * Presentation: plays the add-to-bag moment over the page (see bag-flight.ts for the path and timings).
 * The layer stays in the DOM, hidden, so its parts are ready to animate the instant the shopper clicks.
 * It is decorative: screen readers hear the button change to "Adding…" and then the bag opening.
 */
'use client';

import { useImperativeHandle, useRef } from 'react';
import type { ReactElement, Ref, RefObject } from 'react';

import {
  FLIGHT_TIMELINE,
  arcFrames,
  flyToBagFrames,
  isFlyable,
  liftOffRect,
} from './bag-flight';
import type { Rect } from './bag-flight';

/** One run of the animation. `finished` always resolves, also when the run is cancelled or skipped. */
export interface BagFlightRun {
  readonly finished: Promise<void>;
  readonly cancel: () => void;
}

export interface BagFlightHandle {
  readonly play: (source: HTMLImageElement | null) => BagFlightRun;
}

interface BagFlightProps {
  readonly ref: Ref<BagFlightHandle>;
  readonly bagButtonRef: RefObject<HTMLButtonElement | null>;
}

const EASE = {
  out: 'cubic-bezier(0.22, 1, 0.36, 1)',
  inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
  drop: 'cubic-bezier(0.34, 1.4, 0.64, 1)',
} as const;

const IDLE_RUN: BagFlightRun = {
  finished: Promise.resolve(),
  cancel: () => undefined,
};

const toRect = (element: Element): Rect => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
};

const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const timing = (
  step: keyof typeof FLIGHT_TIMELINE,
  easing: string,
): KeyframeAnimationOptions => ({
  ...FLIGHT_TIMELINE[step],
  easing,
  fill: 'both',
});

export function BagFlight({ ref, bagButtonRef }: BagFlightProps): ReactElement {
  const layerRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const pieceRef = useRef<HTMLImageElement>(null);
  const lidRef = useRef<HTMLDivElement>(null);

  /** Starts every step at once with its own delay, so the whole moment is one timeline. */
  function choreograph(source: HTMLImageElement | null): Animation[] {
    const layer = layerRef.current;
    const veil = veilRef.current;
    const box = boxRef.current;
    const piece = pieceRef.current;
    const lid = lidRef.current;
    const bag = bagButtonRef.current;
    if (!layer || !veil || !box || !piece || !lid) return [];

    layer.dataset.playing = 'true';
    const boxRest = toRect(box);
    const animations: Animation[] = [
      veil.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        timing('veilIn', 'linear'),
      ),
      veil.animate([{ opacity: 1 }, { opacity: 0 }], {
        ...timing('veilOut', 'linear'),
        composite: 'replace',
        fill: 'forwards',
      }),
      box.animate(
        [
          { transform: `translateY(${window.innerHeight - boxRest.y}px)` },
          { transform: 'translateY(-10px)', offset: 0.8 },
          { transform: 'translateY(0)' },
        ],
        timing('boxRise', EASE.out),
      ),
      lid.animate(
        [
          { transform: `translateY(${-boxRest.y - 80}px)`, opacity: 0 },
          { opacity: 1, offset: 0.2 },
          { transform: 'translateY(0)', opacity: 1 },
        ],
        timing('lidDrop', EASE.drop),
      ),
      box.animate(
        [
          { transform: 'rotate(0deg)' },
          { transform: 'rotate(-5deg)', offset: 0.2 },
          { transform: 'rotate(4deg)', offset: 0.45 },
          { transform: 'rotate(-2deg)', offset: 0.7 },
          { transform: 'rotate(0deg)' },
        ],
        { ...timing('shake', EASE.inOut), composite: 'add' },
      ),
    ];

    if (bag) {
      animations.push(
        box.animate(flyToBagFrames(boxRest, toRect(bag)), {
          ...timing('flyToBag', EASE.inOut),
          composite: 'add',
        }),
        // The box melts into the icon as it arrives rather than sitting on top of it.
        box.animate(
          [{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }],
          timing('flyToBag', EASE.inOut),
        ),
        bag.animate(
          [
            { transform: 'scale(1)' },
            { transform: 'scale(1.3)', offset: 0.4 },
            { transform: 'scale(1)' },
          ],
          timing('bagPulse', EASE.out),
        ),
      );
    }

    const sourceRect = source ? toRect(source) : null;
    if (source && sourceRect && isFlyable(sourceRect)) {
      const inView = liftOffRect(
        sourceRect,
        window.innerWidth,
        window.innerHeight,
      );
      const relative: Rect = {
        ...inView,
        x: inView.x - boxRest.x,
        y: inView.y - boxRest.y,
      };
      piece.src = source.currentSrc || source.src;
      piece.style.width = `${relative.width}px`;
      piece.style.height = `${relative.height}px`;
      animations.push(
        piece.animate(
          arcFrames(relative, boxRest.width).map((frame) => ({
            ...frame,
            opacity: 1,
          })),
          // Forwards only: until its turn the piece stays hidden (opacity 0 in CSS), not parked on the box.
          { ...timing('pieceArc', EASE.inOut), fill: 'forwards' },
        ),
      );
    }
    return animations;
  }

  function reset(): void {
    const layer = layerRef.current;
    const piece = pieceRef.current;
    if (layer) delete layer.dataset.playing;
    if (piece) piece.removeAttribute('src');
  }

  function play(source: HTMLImageElement | null): BagFlightRun {
    if (prefersReducedMotion()) return IDLE_RUN;
    const animations = choreograph(source);
    if (animations.length === 0) return IDLE_RUN;

    const stop = (): void => {
      for (const animation of animations) animation.cancel();
    };
    const finished = Promise.allSettled(
      animations.map((animation) => animation.finished),
    ).then((): void => {
      for (const animation of animations) animation.cancel();
      reset();
    });
    return { finished, cancel: stop };
  }

  useImperativeHandle(ref, (): BagFlightHandle => ({ play }));

  /** A click anywhere skips to the end, so the moment never stands between the shopper and the bag. */
  function handleSkip(): void {
    for (const animation of document.getAnimations()) {
      const target = (animation.effect as KeyframeEffect | null)?.target;
      if (target && layerRef.current?.contains(target)) animation.finish();
      if (target && target === bagButtonRef.current) animation.finish();
    }
  }

  return (
    <div
      ref={layerRef}
      className="ah-flight"
      aria-hidden="true"
      onClick={handleSkip}
    >
      <div ref={veilRef} className="ah-flight-veil" />
      <div ref={boxRef} className="ah-flight-box">
        <div className="ah-flight-inside" />
        <div className="ah-flight-tissue" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={pieceRef} className="ah-flight-piece" alt="" />
        <div className="ah-flight-front">
          <span className="ah-flight-name">araaha</span>
          <span className="ah-flight-sub">Jewels</span>
        </div>
        <div ref={lidRef} className="ah-flight-lid" />
      </div>
    </div>
  );
}
