/** UI adapter: scrubs the hero film from scroll and publishes progress as one CSS variable. */
'use client';

import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

import { FILM } from './content';

const SCROLL_RESPONSE_MS = 110;
const MAX_FRAME_DELTA_MS = 64;
// Half a film frame: closer than this and a seek would show the same picture.
const SEEK_TOLERANCE_S = 1 / 24;

function clampUnit(value: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

/** Returns `ready` once the first frame shows and `still` when motion is off or the film fails, so the page can show the photograph instead. */
export function useFilm(
  sectionRef: RefObject<HTMLElement | null>,
  videoRef: RefObject<HTMLVideoElement | null>,
): { ready: boolean; still: boolean } {
  const [ready, setReady] = useState(false);
  const [still, setStill] = useState(false);

  useEffect((): (() => void) => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return (): void => {};
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) {
      const stillId = requestAnimationFrame((): void => setStill(true));
      return (): void => cancelAnimationFrame(stillId);
    }
    const viewport = section.firstElementChild as HTMLElement;
    let frameId = 0;
    let current = 0;
    let target = 0;
    let previousTime: number | undefined;

    // The browser decodes the film in hardware; a keyframe every four frames keeps each seek short.
    const isLarge = window.innerWidth * window.devicePixelRatio > 1600;
    video.src = isLarge ? FILM.large : FILM.small;

    function seek(): void {
      if (!video || !video.duration || video.seeking) return;
      const time = clampUnit(current / FILM.end) * (video.duration - 0.05);
      if (Math.abs(video.currentTime - time) > SEEK_TOLERANCE_S)
        video.currentTime = time;
    }

    function tick(time: number): void {
      const elapsed =
        previousTime === undefined
          ? 16
          : Math.min(time - previousTime, MAX_FRAME_DELTA_MS);
      previousTime = time;
      current +=
        (target - current) * (1 - Math.exp(-elapsed / SCROLL_RESPONSE_MS));
      if (Math.abs(target - current) < 0.0005) current = target;
      viewport.style.setProperty('--p', current.toFixed(4));
      viewport.dataset.started = String(current > 0.08);
      viewport.dataset.landed = String(current > 0.86);
      seek();
      frameId = current === target ? 0 : requestAnimationFrame(tick);
    }

    function handleScroll(): void {
      if (!section) return;
      const headerHeight = window.innerHeight - viewport.offsetHeight;
      const distance = section.offsetHeight - viewport.offsetHeight;
      target = clampUnit(
        (headerHeight - section.getBoundingClientRect().top) /
          Math.max(1, distance),
      );
      if (!frameId) {
        previousTime = undefined;
        frameId = requestAnimationFrame(tick);
      }
    }

    function handleLoaded(): void {
      setReady(true);
      // iOS only paints seeks after one play; pausing at once keeps the film still.
      video
        ?.play()
        .then((): void => video.pause())
        .catch((): void => {});
      handleScroll();
    }
    function handleError(): void {
      setStill(true);
    }
    function handleMotionChange(): void {
      if (media.matches) setStill(true);
    }

    video.addEventListener('loadeddata', handleLoaded, { once: true });
    // A seek that lands after scrolling stopped is caught up here.
    video.addEventListener('seeked', seek);
    video.addEventListener('error', handleError);
    window.addEventListener('scroll', handleScroll, { passive: true });
    media.addEventListener('change', handleMotionChange);
    return (): void => {
      cancelAnimationFrame(frameId);
      video.removeEventListener('loadeddata', handleLoaded);
      video.removeEventListener('seeked', seek);
      video.removeEventListener('error', handleError);
      window.removeEventListener('scroll', handleScroll);
      media.removeEventListener('change', handleMotionChange);
    };
  }, [sectionRef, videoRef]);

  return { ready, still };
}
