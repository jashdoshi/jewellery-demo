/** Presentation layer: the Araaha Jewels homepage. */
'use client';

import Link from 'next/link';
import { useRef } from 'react';
import type { CSSProperties, ReactElement } from 'react';

import { SiteShell } from '@/features/shell/SiteShell';

import { CATEGORIES, CATEGORY_TILES, FILM, SHAPES } from './content';
import { FeaturedPieces } from './FeaturedPieces';
import { Promises } from './Promises';
import { ShapeTile } from './ShapeTile';
import { useFilm } from './use-film';

const HEADLINE = ['Worthy', 'of', 'every', 'milestone'] as const;

/** Renders the film-first Araaha homepage inside the shared shell. */
export function Home(): ReactElement {
  const filmRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { ready, still } = useFilm(filmRef, videoRef);

  const filmClass = ['ah-film', ready && 'is-ready', still && 'is-still']
    .filter(Boolean)
    .join(' ');

  return (
    <SiteShell flush>
      {/* 1. The film. Scroll draws the pendant out of molten gold, then hands over to the photograph. */}
      <section
        ref={filmRef}
        className={filmClass}
        aria-label="Worthy of every milestone"
      >
        <div className="ah-film-viewport">
          <div className="ah-film-card">
            <video
              ref={videoRef}
              className="ah-film-video"
              poster={FILM.poster}
              muted
              playsInline
              preload="auto"
              aria-hidden="true"
            />
            <figure className="ah-film-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/diamond-editorial.webp"
                alt="An oval lab-grown diamond pendant on a fine gold chain."
                width={1536}
                height={1024}
                fetchPriority="high"
              />
              <figcaption>
                <span className="ah-film-leader" aria-hidden="true" />
                <span>
                  <strong>Oval solitaire pendant</strong>
                  Lab-grown diamond in 18KT gold
                </span>
              </figcaption>
            </figure>
            <p className="ah-film-beat ah-film-beat--one">
              Drawn from gold, by hand
            </p>
            <p className="ah-film-beat ah-film-beat--two">
              Made to be worn every day, not kept in a locker
            </p>
            <div className="ah-film-intro">
              <h1>Worthy of every milestone</h1>
              <p>
                Gold, silver and lab-grown diamonds from Soni Ladhubhai
                Jewellers, Mumbai.
              </p>
              <Link className="ah-button" href="/collections/all">
                Shop the collection
              </Link>
            </div>
            <div className="ah-film-copy">
              {/* The film's closing line repeats the heading as display type. */}
              <p className="ah-film-headline" aria-hidden="true">
                {HEADLINE.map((word, index): ReactElement => (
                  <span key={word} style={{ '--i': index } as CSSProperties}>
                    {word}
                  </span>
                ))}
              </p>
              <div className="ah-film-actions">
                <Link className="ah-button" href="/collections/all">
                  Shop the collection
                </Link>
                <Link className="ah-link" href="/pages/our-story">
                  Our story
                </Link>
              </div>
            </div>
          </div>
          <p className="ah-film-hint" aria-hidden="true">
            Scroll
          </p>
        </div>
      </section>

      {/* 2. Explore by category. */}
      <section
        id="shop"
        className="ah-section ah-section--center"
        aria-labelledby="ah-category-title"
      >
        <h2 id="ah-category-title">Explore by category</h2>
        <div className="ah-tiles">
          {CATEGORY_TILES.map((tile): ReactElement => (
            <Link
              key={tile.label}
              className="ah-tile"
              href={`/collections/${tile.label.toLowerCase()}`}
            >
              <span className="ah-tile-image">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tile.image} alt={tile.alt} loading="lazy" />
                {/* The same piece worn, shown on hover. Decorative: the alt above already names the piece. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="ah-tile-worn"
                  src={tile.worn}
                  alt=""
                  loading="lazy"
                />
              </span>
              <span className="ah-tile-label">{tile.label}</span>
              <span className="ah-tile-note">
                {
                  CATEGORIES.find((item): boolean => item.label === tile.label)
                    ?.note
                }
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Shop by shape. Placed high on request; move this block to reorder. */}
      <section
        className="ah-section ah-section--center"
        aria-labelledby="ah-shape-title"
      >
        <h2 id="ah-shape-title">Shop by shape</h2>
        <div className="ah-shapes">
          {SHAPES.map((shape): ReactElement => (
            <ShapeTile key={shape} shape={shape} />
          ))}
        </div>
      </section>

      {/* 4. Lab-grown, as an editorial split. */}
      <section
        id="lab-grown"
        className="ah-editorial"
        aria-labelledby="ah-lab-title"
      >
        <figure className="ah-editorial-lead">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/home/lab-velvet.webp"
            alt="An oval diamond solitaire in an open olive velvet ring box on terracotta sand, in hard sun."
            loading="lazy"
          />
        </figure>
        <div className="ah-editorial-side">
          <div className="ah-editorial-copy">
            <h2 id="ah-lab-title">The same fire. A new kind of diamond.</h2>
            <p>
              Real diamonds, grown rather than mined, set by a family that has
              worked with natural diamonds since 1998. Certified, and priced
              line by line.
            </p>
            <Link className="ah-button" href="/collections/lab-grown">
              Explore lab-grown
            </Link>
          </div>
          <figure className="ah-editorial-detail">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/home/lab-rope.webp"
              alt="Gold huggie earrings with pear diamond drops hung on a spool of mustard rope, beside cream cord and a needle."
              loading="lazy"
            />
          </figure>
        </div>
      </section>

      {/* 5. For the moments: a lifestyle photograph beside one piece. */}
      <section
        id="everyday"
        className="ah-moments"
        aria-labelledby="ah-moments-title"
      >
        <figure className="ah-moments-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/home/moments-hands.webp"
            alt="Hands resting on an ivory silk saree with a red border, wearing thin gold bangles, a diamond tennis bracelet and a gold band."
            loading="lazy"
          />
        </figure>
        <div className="ah-moments-side">
          <h2 id="ah-moments-title">For the moments you&rsquo;ve earned</h2>
          <Link className="ah-moments-piece" href="/products/arc-band">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/home/band-silk.webp"
              alt="The Arc Band in 18KT yellow gold, resting on teal silk."
              loading="lazy"
            />
          </Link>
          <ul className="ah-moments-links">
            <li>
              <h3>For her</h3>
              <p>
                Your first salary, her first piece from you. Fine jewellery
                priced for young professionals.
              </p>
              <Link className="ah-link" href="/collections/gifts">
                Shop gifts
              </Link>
            </li>
            <li>
              <h3>For yourself</h3>
              <p>Everyday silver. Pieces you&rsquo;ll reach for.</p>
              <Link className="ah-link" href="/collections/silver">
                Shop silver
              </Link>
            </li>
          </ul>
        </div>
      </section>

      {/* 6. Pieces, with live prices. */}
      <FeaturedPieces />

      {/* 7. Two invitations. */}
      <section
        id="custom"
        className="ah-invites"
        aria-label="Custom pieces and our story"
      >
        <Link className="ah-invite" href="/custom">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/home/karigar.webp"
            alt="A goldsmith's hands filing a gold ring on a mandrel at a wooden bench."
            loading="lazy"
          />
          <span className="ah-invite-copy">
            <span className="ah-invite-title">Have something in mind?</span>
            <span className="ah-invite-body">
              Send us a photo or an idea. Our karigars will make it.
            </span>
            <span className="ah-invite-button">Start a custom piece</span>
          </span>
        </Link>
        <Link className="ah-invite" href="/pages/our-story">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/ah-heritage.webp"
            alt="A brass gold scale and a family ledger on an old shop counter."
            loading="lazy"
          />
          <span className="ah-invite-copy">
            <span className="ah-invite-title">Five generations of craft</span>
            <span className="ah-invite-body">
              From Rajasthan to Mumbai, one family of goldsmiths.
            </span>
            <span className="ah-invite-button">Read our story</span>
          </span>
        </Link>
      </section>

      {/* 8. The promise. */}
      <Promises />
    </SiteShell>
  );
}
