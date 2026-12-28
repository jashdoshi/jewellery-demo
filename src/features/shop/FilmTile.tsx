/** Presentation: a short silent film among the products. It loads and plays only while in view, can be paused, and stays a photograph for people who turn motion off. */
'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';

import { PHONE_MEDIA } from '@/features/shell/media';

import type { FilmShape } from './film-layout';
import type { ShopFilm } from './films';

/**
 * The film starts one screen before it scrolls in, so on a phone connection its first frames have arrived by the
 * time it is seen. Starting only once it showed left the tile blank while it buffered.
 */
const START_AHEAD = '100% 0px';

export function FilmTile({
  film,
  shape,
  side,
}: {
  film: ShopFilm;
  shape: FilmShape;
  side: 'left' | 'right';
}): ReactElement {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  /** The visitor's own choice, which scrolling must not undo. */
  const wantsPlayRef = useRef(true);

  useEffect((): (() => void) | undefined => {
    const video = videoRef.current;
    if (!video) return undefined;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches)
      wantsPlayRef.current = false;
    const observer = new IntersectionObserver(
      ([entry]): void => {
        if (!entry?.isIntersecting) video.pause();
        else if (wantsPlayRef.current) void play(video);
      },
      { rootMargin: START_AHEAD },
    );
    observer.observe(video);
    return (): void => observer.disconnect();
  }, []);

  function handleToggle(): void {
    const video = videoRef.current;
    if (!video) return;
    wantsPlayRef.current = video.paused;
    if (video.paused) void play(video);
    else video.pause();
  }

  return (
    <div className={`ah-film-tile ah-film-tile--${shape} is-${side}`}>
      <Link className="ah-film-tile-link" href={film.href}>
        <video
          ref={videoRef}
          poster={film.poster}
          // The poster is painted behind the video too: Safari drops the poster as soon as play() is called,
          // and the tile would show blank until the first frame decodes.
          style={{
            objectPosition: film.focus,
            backgroundImage: `url(${film.poster})`,
            backgroundPosition: film.focus,
          }}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
          onPlay={(): void => setIsPlaying(true)}
          onPause={(): void => setIsPlaying(false)}
        >
          <source media={PHONE_MEDIA} src={film.phoneVideo} />
          <source src={film.video} />
        </video>
        <span className="ah-film-tile-copy">
          <span className="ah-film-tile-title">{film.title}</span>
          <span className="ah-film-tile-action">{film.action}</span>
        </span>
      </Link>
      <button
        type="button"
        className="ah-film-tile-toggle"
        aria-label={`${isPlaying ? 'Pause' : 'Play'} film: ${film.title}`}
        onClick={handleToggle}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d={isPlaying ? 'M5 3v10M11 3v10' : 'M5 3l8 5-8 5z'} />
        </svg>
      </button>
    </div>
  );
}

async function play(video: HTMLVideoElement): Promise<void> {
  try {
    await video.play();
  } catch {
    // Browsers may refuse, for instance to save power. The poster stays, and the button still works.
  }
}
