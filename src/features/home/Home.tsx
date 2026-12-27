/** Presentation layer: the Araaha Jewels homepage. */
'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';

import { collectionHref } from '@/features/shell/nav';
import { SiteShell } from '@/features/shell/SiteShell';

import { CATEGORY_TILES, SHAPES } from './content';
import { FeaturedPieces } from './FeaturedPieces';
import { GiftBox } from './GiftBox';
import { HeroFilm } from './HeroFilm';
import { Promises } from './Promises';
import { ShapeTile } from './ShapeTile';

/** Renders the film-first Araaha homepage inside the shared shell. */
export function Home(): ReactElement {
  return (
    <SiteShell flush>
      {/* 1. The campaign film, with the wordmark and two ways into the shop. */}
      <HeroFilm />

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
              key={tile.handle}
              className="ah-tile"
              href={collectionHref(tile.handle)}
            >
              <span className="ah-tile-image">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tile.image} alt={tile.alt} loading="lazy" />
              </span>
              <span className="ah-tile-label">{tile.label}</span>
              <span className="ah-tile-note">{tile.note}</span>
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

      {/* 5. The gift box: write the note, then choose the piece. */}
      <GiftBox />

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
            src="/images/home/invite-custom.webp"
            alt="Gold huggie earrings with pear diamond drops hooked into a spool of mustard rope, beside a cream spool and a needle."
            loading="lazy"
          />
          <span className="ah-invite-copy">
            <span className="ah-invite-title">Have something in mind?</span>
            <span className="ah-invite-body">
              Send us a photo or an idea. Our karigars will make it.
            </span>
            <span className="ah-button ah-invite-button">
              Start a custom piece
            </span>
          </span>
        </Link>
        <Link className="ah-invite" href="/pages/our-story">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/home/invite-story.webp"
            alt="Arms crossed on the back of a teak chair, wearing a diamond tennis bracelet, an oval solitaire ring and a long diamond earring."
            loading="lazy"
          />
          <span className="ah-invite-copy">
            <span className="ah-invite-title">Five generations of craft</span>
            <span className="ah-invite-body">
              From Rajasthan to Mumbai, one family of goldsmiths.
            </span>
            <span className="ah-button ah-invite-button">Read our story</span>
          </span>
        </Link>
      </section>

      {/* 8. The promise. */}
      <Promises />
    </SiteShell>
  );
}
