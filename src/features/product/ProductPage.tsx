/** Presentation layer: a configurable ring and its transparent demo price estimate. */
'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import type { ReactElement } from 'react';

import {
  calculateRingPrice,
  CARATS,
  DEMO_FINE_GOLD_RATE_PAISE,
  DEMO_RATE_CHANGES_PAISE,
  formatPrice,
  GOLD_COLOURS,
  PRICE_NOTE,
  RING_SIZES,
} from './pricing';
import type { RingSelection } from './pricing';

/** Renders one ring with reversible selectors and a fully itemised estimate. */
export function ProductPage(): ReactElement {
  const [selection, setSelection] = useState<RingSelection>({
    carat: 18,
    colour: 'yellow',
    size: 14,
  });
  const [rateUpdateCount, setRateUpdateCount] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<string>('Initial demo quote');
  const reviewRef = useRef<HTMLDialogElement>(null);
  const rateOffset = DEMO_RATE_CHANGES_PAISE.slice(
    0,
    rateUpdateCount % DEMO_RATE_CHANGES_PAISE.length,
  ).reduce((sum: number, change: number): number => sum + change, 0);
  const price = calculateRingPrice(
    selection,
    DEMO_FINE_GOLD_RATE_PAISE + rateOffset,
  );
  const colour =
    GOLD_COLOURS.find((option): boolean => option.id === selection.colour) ??
    GOLD_COLOURS[0];
  const weightGrams = (price.weightMilligrams / 1_000).toFixed(3);

  function handleRateUpdate(): void {
    setRateUpdateCount((count: number): number => count + 1);
    setUpdatedAt(
      `Demo refreshed at ${new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date())}`,
    );
  }

  return (
    <>
      <header className="site-header product-header">
        <nav className="desktop-navigation" aria-label="Main navigation">
          <Link href="/">The story</Link>
          <Link href="/products/arc-band">Collection</Link>
        </nav>
        <Link className="product-back-mobile" href="/">
          Back
        </Link>
        <Link className="wordmark" href="/">
          JEMS N JEWELS
        </Link>
        <span className="product-header-note">Made personal.</span>
      </header>
      <main className="product-layout">
        <section className="product-gallery" aria-label="Product photographs">
          <div className="product-breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <span>Rings</span>
            <span>/</span>
            <span>The Arc Band</span>
          </div>
          <div className="ring-image-wrap">
            {GOLD_COLOURS.map((option): ReactElement => (
              // Native images keep colour variants available without an image server.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={option.id}
                src={`/images/arc-band-${option.id}.webp`}
                className={
                  selection.colour === option.id
                    ? 'ring-image is-selected'
                    : 'ring-image'
                }
                alt={`The Arc Band in polished ${option.label.toLowerCase()}`}
                width={1254}
                height={1254}
                aria-hidden={selection.colour !== option.id}
                fetchPriority={option.id === 'yellow' ? 'high' : 'auto'}
              />
            ))}
          </div>
          <div className="gallery-caption">
            <span>A continuous curve. A personal signature.</span>
            <span>3.5 mm band</span>
          </div>
        </section>
        <section
          className="product-information"
          aria-labelledby="product-title"
        >
          <div className="product-heading">
            <span className="product-category">The everyday collection</span>
            <h1 id="product-title">The Arc Band</h1>
            <p>A quiet curve in polished gold. Made yours, in every detail.</p>
          </div>
          <div className="product-price" aria-live="polite" aria-atomic="true">
            <strong>
              {formatPrice(price.totalPaise)}
              <sup>*</sup>
            </strong>
            <span>Estimated total · illustrative tax included</span>
          </div>
          <div className="metal-rate-panel">
            <div>
              <span className="demo-rate-label">
                Demo gold rate · {selection.carat}K
              </span>
              <strong>
                {formatPrice(price.ratePaise)}
                <small> / g</small>
              </strong>
            </div>
            <button onClick={handleRateUpdate}>Simulate rate update</button>
            <p>{updatedAt} · Illustrative INR rate, not a live market feed.</p>
          </div>
          <fieldset className="product-options">
            <legend>
              Gold purity <span>{selection.carat}K</span>
            </legend>
            <div className="purity-options">
              {CARATS.map((carat): ReactElement => (
                <button
                  key={carat}
                  aria-pressed={selection.carat === carat}
                  onClick={(): void => setSelection({ ...selection, carat })}
                >
                  {carat}K
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="product-options">
            <legend>
              Colour <span>{colour.label}</span>
            </legend>
            <div className="colour-options">
              {GOLD_COLOURS.map((option): ReactElement => (
                <button
                  key={option.id}
                  className={`colour-option colour-option--${option.id}`}
                  aria-label={option.label}
                  aria-pressed={selection.colour === option.id}
                  onClick={(): void =>
                    setSelection({ ...selection, colour: option.id })
                  }
                >
                  <span aria-hidden="true" />
                  {option.label.replace(' gold', '')}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="product-options">
            <legend>
              Ring size <span>Indian size {selection.size}</span>
            </legend>
            <div className="size-options">
              {RING_SIZES.map((size): ReactElement => (
                <button
                  key={size}
                  aria-label={`Ring size ${size}`}
                  aria-pressed={selection.size === size}
                  onClick={(): void => setSelection({ ...selection, size })}
                >
                  {size}
                </button>
              ))}
            </div>
          </fieldset>
          <section
            id="price-breakdown"
            className="price-breakdown"
            aria-labelledby="breakdown-title"
          >
            <h2 id="breakdown-title">Every detail, accounted for.</h2>
            <dl>
              <div>
                <dt>
                  Gold{' '}
                  <small>
                    {weightGrams} g × {formatPrice(price.ratePaise)}/g
                  </small>
                </dt>
                <dd>{formatPrice(price.metalPaise)}</dd>
              </div>
              <div>
                <dt>
                  Making charges{' '}
                  <small>12% of gold value · minimum ₹1,800</small>
                </dt>
                <dd>{formatPrice(price.makingPaise)}</dd>
              </div>
              <div>
                <dt>
                  {selection.colour === 'white'
                    ? 'Rhodium finishing'
                    : 'Colour finishing'}
                  <small>
                    {selection.colour === 'yellow'
                      ? 'Included for yellow gold'
                      : `${colour.label} finish`}
                  </small>
                </dt>
                <dd>{formatPrice(price.finishPaise)}</dd>
              </div>
              <div>
                <dt>
                  Illustrative tax{' '}
                  <small>3% of gold, making and finishing</small>
                </dt>
                <dd>{formatPrice(price.taxPaise)}</dd>
              </div>
              <div className="breakdown-total">
                <dt>Estimated total*</dt>
                <dd>{formatPrice(price.totalPaise)}</dd>
              </div>
            </dl>
            <p className="price-asterisk">{PRICE_NOTE}</p>
          </section>
          <button
            className="review-selection"
            onClick={(): void => reviewRef.current?.showModal()}
          >
            Review your selection <span aria-hidden="true">+</span>
          </button>
          <p className="product-demo-note">
            A product experience demo. No order or payment is placed.
          </p>
        </section>
      </main>
      <footer className="product-footer">
        <Link href="/">JEMS N JEWELS</Link>
        <span>Considered in every detail.</span>
      </footer>
      <dialog
        ref={reviewRef}
        className="details-dialog"
        onClick={(event): void => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <button
          className="dialog-close"
          aria-label="Close selection"
          onClick={(): void => reviewRef.current?.close()}
        >
          ×
        </button>
        <p className="dialog-brand">JEMS N JEWELS</p>
        <h2>Your Arc Band.</h2>
        <p>
          {selection.carat}K {colour.label.toLowerCase()} · Indian size{' '}
          {selection.size}
          <br />
          Estimated gold weight: {weightGrams} g
        </p>
        <p className="review-total">{formatPrice(price.totalPaise)}*</p>
        <p className="demo-note">{PRICE_NOTE}</p>
        <button
          className="text-button"
          onClick={(): void => reviewRef.current?.close()}
        >
          Keep exploring <span aria-hidden="true">+</span>
        </button>
      </dialog>
    </>
  );
}
