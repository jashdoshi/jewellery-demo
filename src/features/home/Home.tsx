/** Presentation layer: the Araaha Jewels homepage. Front end only; shop logic comes later. */
'use client';

import { Inter, Newsreader } from 'next/font/google';
import Link from 'next/link';
import { useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';

import {
  CATEGORIES,
  CATEGORY_TILES,
  FILM,
  NAME_PARTS,
  PALETTES,
  PROMISES,
  SAMPLE_PIECES,
  SHAPES,
} from './content';
import type { PaletteId } from './content';
import { Header } from './Header';
import { PromiseIcon } from './Icons';
import { ShapeIcon } from './Shapes';
import { useFilm } from './use-film';
import './home.css';

const serif = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--ah-serif',
});
const sans = Inter({ subsets: ['latin'], variable: '--ah-sans' });

const PRODUCT_HREF = '/products/arc-band';
const HEADLINE = ['Worthy', 'of', 'every', 'milestone'] as const;

/** Renders the film-first Araaha homepage with a review-only palette switcher. */
export function Home(): ReactElement {
  const [palette, setPalette] = useState<PaletteId>('ivory');
  const filmRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { ready, still } = useFilm(filmRef, videoRef);

  const filmClass = ['ah-film', ready && 'is-ready', still && 'is-still']
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={`ah ${serif.variable} ${sans.variable}`}
      data-palette={palette}
    >
      <a className="ah-skip" href="#main">
        Skip to content
      </a>

      <Header />

      <main id="main">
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
                    Lab-grown diamond · 18KT gold
                  </span>
                </figcaption>
              </figure>
              <p className="ah-film-beat ah-film-beat--one">
                Drawn from gold, by hand
              </p>
              <p className="ah-film-beat ah-film-beat--two">
                Made to be worn every day, not kept in a locker
              </p>
              <div className="ah-film-copy">
                <h1>
                  {HEADLINE.map((word, index): ReactElement => (
                    <span key={word} style={{ '--i': index } as CSSProperties}>
                      {word}
                    </span>
                  ))}
                </h1>
                <div className="ah-film-actions">
                  <Link className="ah-button" href={PRODUCT_HREF}>
                    Shop the collection
                  </Link>
                  <a className="ah-link" href="#custom">
                    Our story
                  </a>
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
              <Link key={tile.label} className="ah-tile" href={PRODUCT_HREF}>
                <span className="ah-tile-image">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={tile.image} alt={tile.alt} loading="lazy" />
                </span>
                <span className="ah-tile-label">{tile.label}</span>
                <span className="ah-tile-note">
                  {
                    CATEGORIES.find(
                      (item): boolean => item.label === tile.label,
                    )?.note
                  }
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. Lab-grown, as an editorial split. */}
        <section
          id="lab-grown"
          className="ah-editorial"
          aria-labelledby="ah-lab-title"
        >
          <div className="ah-editorial-copy">
            <h2 id="ah-lab-title">The same fire. A new kind of diamond.</h2>
            <p>
              Real diamonds, grown rather than mined, set by a family that has
              worked with natural diamonds since 1998. Certified, and priced
              line by line.
            </p>
            <Link className="ah-button" href={PRODUCT_HREF}>
              Explore lab-grown
            </Link>
          </div>
          <div className="ah-editorial-collage">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/ah-loose.webp"
              alt="Loose lab-grown diamonds in several cuts on diamond paper, with tweezers and a loupe."
              loading="lazy"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/ah-k2.webp"
              alt="An oval diamond pendant in a four-prong gold setting on polished stone."
              loading="lazy"
            />
          </div>
        </section>

        {/* 4. For the moments: a lifestyle photograph beside one piece. */}
        <section
          id="everyday"
          className="ah-moments"
          aria-labelledby="ah-moments-title"
        >
          <figure className="ah-moments-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/ah-bride.webp"
              alt="A woman in an ivory silk saree wearing fine gold and diamond jewellery."
              loading="lazy"
            />
          </figure>
          <div className="ah-moments-side">
            <h2 id="ah-moments-title">For the moments you&rsquo;ve earned</h2>
            <Link className="ah-moments-piece" href={PRODUCT_HREF}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/arc-band-yellow.webp"
                alt="The Arc Band in 18KT yellow gold."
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
                <a className="ah-link" href="#shop">
                  Shop gifts
                </a>
              </li>
              <li>
                <h3>For yourself</h3>
                <p>
                  Everyday silver, from ₹2,000. Pieces you&rsquo;ll reach for.
                </p>
                <a className="ah-link" href="#shop">
                  Shop silver
                </a>
              </li>
            </ul>
          </div>
        </section>

        {/* 5. Discover by shape. */}
        <section
          className="ah-section ah-section--center"
          aria-labelledby="ah-shape-title"
        >
          <h2 id="ah-shape-title">Start with the stone</h2>
          <div className="ah-shapes">
            {SHAPES.map((shape): ReactElement => (
              <Link key={shape} className="ah-shape" href={PRODUCT_HREF}>
                <ShapeIcon shape={shape} />
                <span>{shape}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* 6. Pieces. */}
        <section className="ah-section" aria-labelledby="ah-pieces-title">
          <div className="ah-section-head">
            <h2 id="ah-pieces-title">Find your piece</h2>
            <Link className="ah-link" href={PRODUCT_HREF}>
              View all
            </Link>
          </div>
          <div className="ah-pieces">
            <Link className="ah-pieces-lead" href={PRODUCT_HREF}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/ah-rings.webp" alt="" loading="lazy" />
              <span>Solitaire rings</span>
            </Link>
            {SAMPLE_PIECES.map((piece, index): ReactElement => (
              <Link
                key={`${piece.metal}-${index}`}
                className="ah-piece"
                href={PRODUCT_HREF}
              >
                <span className="ah-piece-image">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={piece.image} alt="" loading="lazy" />
                </span>
                <span className="ah-piece-name">{piece.name}</span>
                <span className="ah-piece-meta">{piece.metal}</span>
                <span className="ah-piece-price">{piece.price}</span>
              </Link>
            ))}
          </div>
          <p className="ah-note">
            Sample pieces for layout. The first collection is still being
            finalised.
          </p>
        </section>

        {/* 7. Two invitations. */}
        <section
          id="custom"
          className="ah-invites"
          aria-label="Custom pieces and our story"
        >
          <a className="ah-invite" href="#main">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/ah-karigar.webp"
              alt="A goldsmith's hands shaping a gold ring on a mandrel."
              loading="lazy"
            />
            <span className="ah-invite-copy">
              <span className="ah-invite-title">Have something in mind?</span>
              <span className="ah-invite-body">
                Send us a photo or an idea. Our karigars will make it.
              </span>
              <span className="ah-invite-button">Start a custom piece</span>
            </span>
          </a>
          <a className="ah-invite" href="#custom">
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
          </a>
        </section>

        {/* 8. The name. */}
        <section className="ah-name" aria-labelledby="ah-name-title">
          <h2 id="ah-name-title">Why Araaha</h2>
          <div className="ah-name-grid">
            {NAME_PARTS.map((part): ReactElement => (
              <article key={part.meaning}>
                <p className="ah-name-mark">{part.mark}</p>
                <p className="ah-name-script">{part.script}</p>
                <h3>{part.meaning}</h3>
                <p>{part.body}</p>
              </article>
            ))}
          </div>
          <p className="ah-name-close">
            When you buy something for yourself, or for someone you love, you
            should know you&rsquo;re worth it.
          </p>
        </section>

        {/* 9. The promise. */}
        <section className="ah-promises" aria-labelledby="ah-promise-title">
          <h2 id="ah-promise-title">The Araaha promise</h2>
          <div className="ah-promise-row">
            {PROMISES.map((item, index): ReactElement => (
              <article key={item.title}>
                <PromiseIcon index={index} />
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="ah-footer">
        <div className="ah-footer-brand">
          <p className="ah-footer-logo">Araaha</p>
          <p>A brand of Soni Ladhubhai Jewellers, Mumbai.</p>
        </div>
        <div>
          <h3>Shop</h3>
          <a href="#shop">Gold</a>
          <a href="#everyday">Silver</a>
          <a href="#lab-grown">Lab-grown diamonds</a>
          <a href="#shop">Gifts</a>
        </div>
        <div>
          <h3>Help</h3>
          <a href="#main">Size guide</a>
          <a href="#main">Jewellery care</a>
          <a href="#main">Shipping and returns</a>
          <a href="#main">Contact</a>
        </div>
        <div>
          <h3>About</h3>
          <a href="#custom">Our story</a>
          <a href="#main">Privacy</a>
          <a href="#main">Terms</a>
          <a href="#main">Grievance officer</a>
        </div>
        <p className="ah-footer-legal">
          © 2027 Araaha Jewels. All rights reserved.
        </p>
      </footer>

      <div
        className="ah-palette"
        role="group"
        aria-label="Colour direction (design review)"
      >
        <span>Colour direction</span>
        {PALETTES.map((item): ReactElement => (
          <button
            key={item.id}
            type="button"
            className="ah-swatch"
            data-swatch={item.id}
            aria-pressed={palette === item.id}
            onClick={(): void => setPalette(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
