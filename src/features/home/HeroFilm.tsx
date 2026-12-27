/**
 * Presentation: the campaign hero. One silent looping film, cut from a single generated clip (necklace, veil,
 * ring) and slowed, full-bleed under the header, with the headline and two ways into the shop over its calm
 * left side. Phones get their own 9:16 cut. With reduced motion the film stays on its first frame.
 */
'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';

import { PHONE_MEDIA } from '@/features/shell/media';

import { HERO } from './content';

export function HeroFilm(): ReactElement {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect((): void => {
    const video = videoRef.current;
    if (!video) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // intentional fire-and-forget: a refused autoplay (data saver, low power mode) leaves the first frame
    // showing behind the video, which is the intended fallback, so there is nothing to recover or report.
    video.play().catch((): void => undefined);
  }, []);

  return (
    <section className="ah-hero" aria-labelledby="ah-hero-title">
      {/* No poster attribute: the section draws the first frame behind the video, 16:9 or 9:16 by media query. */}
      <video
        ref={videoRef}
        className="ah-hero-video"
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
      >
        <source media={PHONE_MEDIA} src={HERO.film.phone} />
        <source src={HERO.film.desktop} />
      </video>
      <div className="ah-hero-shade" />
      <div className="ah-hero-copy">
        <h1 id="ah-hero-title" className="ah-hero-title">
          {HERO.title}
        </h1>
        <p className="ah-hero-body">{HERO.body}</p>
        <div className="ah-hero-links">
          {HERO.links.map((link): ReactElement => (
            <Link key={link.href} className="ah-hero-link" href={link.href}>
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
