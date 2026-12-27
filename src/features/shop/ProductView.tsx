/** Presentation: one piece. Gallery, options, the live price with its line-by-line breakup, Buy or Enquire, delivery, details and reviews. */
'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';

import { track } from '@/features/commerce/analytics';
import { CartError, useCart } from '@/features/commerce/use-cart';
import { EnquiryForm } from '@/features/forms/Forms';
import { Dialog } from '@/features/shell/Dialog';
import { rupees } from '@/features/shell/format';
import { useShell } from '@/features/shell/shell-context';
import type { ProductPageData } from '@/server/storefront';

import { BAND_MODELS, metalColour } from './band-model';
import { Band360 } from './Band360';
import { defaultVariant } from './default-variant';
import { metalLabel } from './metal-label';
import { PincodeCheck } from './PincodeCheck';
import { PriceBreakup } from './PriceBreakup';
import { Reviews } from './Reviews';
import { WishlistButton } from './WishlistButton';

type Variant = ProductPageData['variants'][number];

const isDefault = (option: {
  name: string;
  values: readonly string[];
}): boolean =>
  option.values.length <= 1 ||
  (option.name === 'Title' && option.values[0] === 'Default Title');

function grams(milligrams: number): string {
  return `${(milligrams / 1_000).toFixed(2)} g`;
}

function selectionOf(variant: Variant): Record<string, string> {
  return Object.fromEntries(
    variant.options.map((option) => [option.name, option.value]),
  );
}

export function ProductView({
  data,
  whatsapp,
}: {
  data: ProductPageData;
  whatsapp: string | null;
}): ReactElement {
  const { product, variants, availability } = data;
  const options = product.options.filter((option) => !isDefault(option));
  const initial = useMemo((): Variant => defaultVariant(data), [data]);
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    selectionOf(initial),
  );
  const [enquiring, setEnquiring] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const { cart, add } = useCart();
  const { openBag, flyToBag } = useShell();
  const leadImageRef = useRef<HTMLImageElement>(null);

  const variant = useMemo(
    (): Variant =>
      variants.find((item) =>
        item.options.every((option) => selected[option.name] === option.value),
      ) ?? initial,
    [variants, selected, initial],
  );
  const breakdown = variant.breakdown;
  // Per variant: the 18KT ring in the bag does not mark the 14KT one as added.
  const bagLine = cart.lines.find((line) => line.variantId === variant.id);

  useEffect((): void => {
    track('view_item', {
      item_id: product.handle,
      value: initial.pricePaise / 100,
    });
  }, [product.handle, initial.pricePaise]);

  const storeVariant = product.variants.find((item) => item.id === variant.id);
  const gallery = useMemo(() => {
    const lead = storeVariant?.image;
    return lead
      ? [lead, ...product.images.filter((image) => image.url !== lead.url)]
      : product.images;
  }, [storeVariant, product.images]);

  function choose(name: string, value: string): void {
    const next = { ...selected, [name]: value };
    // Keep the other choices when that combination exists; otherwise take the nearest variant with this value.
    const exact = variants.find((item) =>
      item.options.every((option) => next[option.name] === option.value),
    );
    const nearest = variants.find((item) =>
      item.options.some(
        (option) => option.name === name && option.value === value,
      ),
    );
    setSelected(exact ? next : nearest ? selectionOf(nearest) : next);
    setMessage(null);
  }

  async function addToBag(): Promise<void> {
    setAdding(true);
    setMessage(null);
    // The piece flies into its box while the bag saves it; the bag opens once both are done.
    const flight = flyToBag(leadImageRef.current);
    try {
      await add(variant.id, 1);
      await flight.finished;
      openBag();
    } catch (error) {
      flight.cancel();
      setMessage(
        error instanceof CartError
          ? error.message
          : 'Could not add to the bag. Please try again.',
      );
    } finally {
      setAdding(false);
    }
  }

  const purity = selected.Purity ?? product.spec.purity ?? '';
  const colour = selected.Colour?.toLowerCase() ?? product.spec.colour ?? '';
  const metal = metalLabel(product.spec.metal, purity, colour);
  const variantLabel =
    variant.title !== 'Default Title' ? variant.title : undefined;
  const stone = product.spec.stones[0];
  // A product with a 3D model opens on it; its photographs follow.
  const band = BAND_MODELS[product.handle];

  return (
    <div className="ah-product">
      <nav className="ah-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/collections/${product.category.toLowerCase() || 'all'}`}>
          {product.category || 'Jewellery'}
        </Link>
      </nav>

      <div className="ah-product-gallery">
        {band && gallery[0] && (
          <Band360
            band={band}
            colour={metalColour(selected.Colour ?? product.spec.colour)}
            poster={gallery[0].url}
            title={product.title}
          />
        )}
        {gallery.map((image, index): ReactElement => (
          <figure
            key={image.url}
            className={index === 0 && !band ? 'is-lead' : undefined}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={index === 0 ? leadImageRef : undefined}
              src={image.url}
              alt={image.altText ?? product.title}
              fetchPriority={index === 0 ? 'high' : undefined}
              loading={index === 0 ? 'eager' : 'lazy'}
            />
          </figure>
        ))}
      </div>

      <div className="ah-product-panel">
        <div className="ah-product-title">
          <h1>{product.title}</h1>
          <WishlistButton handle={product.handle} title={product.title} />
        </div>
        <p className="ah-product-price">{rupees(variant.pricePaise)}</p>
        <p className="ah-muted ah-small">
          Includes 3% GST.{' '}
          {data.goldRatePaise && product.spec.metal === 'gold'
            ? `${data.liveRates ? 'Gold today' : 'Sample gold rate'}: ${rupees(data.goldRatePaise)}/g for 24KT.`
            : null}
        </p>

        <p className="ah-product-lede">{product.description}</p>

        {options.map((option): ReactElement => (
          <fieldset key={option.name} className="ah-option">
            <legend>
              {option.name}{' '}
              <span className="ah-muted">{selected[option.name]}</span>
            </legend>
            <div
              className={`ah-option-values${/size/i.test(option.name) ? ' ah-option-values--grid' : ''}`}
            >
              {option.values.map((value): ReactElement => {
                const exists = variants.some((item) =>
                  item.options.some(
                    (choice) =>
                      choice.name === option.name && choice.value === value,
                  ),
                );
                return (
                  <button
                    key={value}
                    type="button"
                    className="ah-option-value"
                    aria-pressed={selected[option.name] === value}
                    disabled={!exists}
                    onClick={() => choose(option.name, value)}
                  >
                    {/colou?r/i.test(option.name) && (
                      <span
                        className={`ah-metal-dot ah-metal-dot--${value.toLowerCase()}`}
                        aria-hidden="true"
                      />
                    )}
                    {value}
                  </button>
                );
              })}
            </div>
            {/size/i.test(option.name) && (
              <Link className="ah-link ah-small" href="/pages/size-guide">
                Size guide
              </Link>
            )}
          </fieldset>
        ))}

        <p className="ah-availability">
          {variant.mode === 'sold_out'
            ? 'Sold out. We can make it again for you.'
            : availability.label}
        </p>

        <div className="ah-product-actions">
          {variant.mode === 'buy' && !bagLine && (
            <button
              type="button"
              className="ah-button ah-button--block"
              disabled={adding}
              onClick={() => void addToBag()}
            >
              {adding ? 'Adding…' : 'Add to bag'}
            </button>
          )}
          {/* Once it is in the bag the button opens the bag, where the quantity is changed, rather than adding again. */}
          {variant.mode === 'buy' && bagLine && (
            <>
              <button
                type="button"
                className="ah-button ah-button--block ah-button--added"
                disabled={adding}
                onClick={openBag}
              >
                {adding ? (
                  'Adding…'
                ) : (
                  <>
                    <svg
                      viewBox="0 0 16 16"
                      width="14"
                      height="14"
                      aria-hidden="true"
                    >
                      <path d="M2.5 8.5 6.5 12.5 13.5 4" />
                    </svg>
                    In your bag · View bag
                  </>
                )}
              </button>
              <p className="ah-muted ah-small ah-product-in-bag">
                {bagLine.quantity > 1
                  ? `${bagLine.quantity} in your bag. `
                  : ''}
                Change the quantity in your bag.
              </p>
            </>
          )}
          {variant.mode === 'sold_out' && (
            <button
              type="button"
              className="ah-button ah-button--block"
              disabled
            >
              Sold out
            </button>
          )}
          <button
            type="button"
            className={`ah-button ah-button--block${variant.mode === 'buy' || variant.mode === 'sold_out' ? ' ah-button--quiet' : ''}`}
            onClick={() => setEnquiring(true)}
          >
            Enquire
          </button>
          {message && (
            <p className="ah-alert" role="alert">
              {message}
            </p>
          )}
          {data.ordersPaused && (
            <p className="ah-muted ah-small">
              We are not taking orders online right now. Enquire and we will
              call you.
            </p>
          )}
          {whatsapp && (
            <a
              className="ah-link ah-small"
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello, I would like to know more about ${product.title}${variantLabel ? ` (${variantLabel})` : ''}.`)}`}
              target="_blank"
              rel="noreferrer"
            >
              Ask us on WhatsApp
            </a>
          )}
        </div>

        <PincodeCheck pricePaise={variant.pricePaise} />

        {breakdown && (
          <details className="ah-accordion" open>
            <summary>Price breakup</summary>
            <PriceBreakup
              breakdown={breakdown}
              metalLabel={metal}
              gstPercent={3}
            />
            <p className="ah-muted ah-small">
              {data.liveRates
                ? 'Worked out from today’s metal rate, updated twice a day. The price at checkout is the one shown here.'
                : 'Sample figures at illustrative rates, not a market quote.'}
            </p>
          </details>
        )}

        <details className="ah-accordion">
          <summary>Details</summary>
          <dl className="ah-specs">
            {product.spec.metal && (
              <div>
                <dt>Metal</dt>
                <dd>
                  {selected.Purity ?? product.spec.purity}{' '}
                  {selected.Colour?.toLowerCase() ?? product.spec.colour ?? ''}{' '}
                  {product.spec.metal}
                </dd>
              </div>
            )}
            {breakdown && (
              <div>
                <dt>Metal weight</dt>
                <dd>{grams(breakdown.weightMilligrams)}</dd>
              </div>
            )}
            {breakdown && breakdown.stones.length > 0 && (
              <div>
                <dt>Gross weight</dt>
                <dd>{grams(breakdown.grossWeightMilligrams)}</dd>
              </div>
            )}
            {stone && (
              <div>
                <dt>Stone</dt>
                <dd>
                  {[
                    stone.carat ? `${stone.carat} ct` : null,
                    stone.shape,
                    stone.type === 'lab-diamond'
                      ? 'lab-grown diamond'
                      : stone.type,
                    stone.quality,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  {stone.count && stone.count > 1
                    ? `, ${stone.count} stones`
                    : ''}
                </dd>
              </div>
            )}
            {product.spec.huid && (
              <div>
                <dt>HUID</dt>
                <dd>{product.spec.huid}</dd>
              </div>
            )}
            {product.spec.certificate && (
              <div>
                <dt>Certificate</dt>
                <dd>{product.spec.certificate}</dd>
              </div>
            )}
            <div>
              <dt>Delivery</dt>
              <dd>{availability.label}</dd>
            </div>
          </dl>
        </details>

        <details className="ah-accordion">
          <summary>Care and returns</summary>
          <p className="ah-muted">
            Every gold piece is BIS hallmarked. Read how to care for it in our{' '}
            <Link href="/pages/jewellery-care">care guide</Link>, and our{' '}
            <Link href="/policies/refund-policy">returns policy</Link>.
          </p>
        </details>

        <Reviews productId={product.id} productTitle={product.title} />
      </div>

      {data.sample && (
        <p className="ah-note ah-product-note">
          A sample piece at illustrative rates. The first collection is still
          being finalised.
        </p>
      )}

      <Dialog
        open={enquiring}
        onClose={() => setEnquiring(false)}
        label="Enquire"
        variant="center"
      >
        <EnquiryForm product={product.title} variant={variantLabel} />
      </Dialog>
    </div>
  );
}
