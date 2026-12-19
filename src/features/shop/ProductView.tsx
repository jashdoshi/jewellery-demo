/** Presentation: one piece. Gallery, options, the live price with its line-by-line breakup, Buy or Enquire, delivery, details and reviews. */
'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { ReactElement } from 'react';

import { track } from '@/features/commerce/analytics';
import { CartError, useCart } from '@/features/commerce/use-cart';
import { EnquiryForm } from '@/features/forms/Forms';
import { Dialog } from '@/features/shell/Dialog';
import { rupees } from '@/features/shell/format';
import { useShell } from '@/features/shell/shell-context';
import type { ProductPageData } from '@/server/storefront';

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

/** Opens on the product's own purity and colour and the middle size, so the first price is the typical one. */
function defaultVariant(data: ProductPageData): Variant {
  const { spec, options } = data.product;
  const sizes =
    options.find((option) => /size/i.test(option.name))?.values ?? [];
  const middleSize = sizes[Math.floor(sizes.length / 2)];
  const score = (variant: Variant): number =>
    (variant.mode === 'sold_out' ? -10 : 0) +
    variant.options.reduce((sum, option) => {
      const value = option.value.toLowerCase();
      if (spec.purity && value === spec.purity.toLowerCase()) return sum + 1;
      if (spec.colour && value === spec.colour) return sum + 1;
      if (/size/i.test(option.name) && option.value === middleSize)
        return sum + 1;
      return sum;
    }, 0);
  return [...data.variants].sort((a, b) => score(b) - score(a))[0];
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
  const { add } = useCart();
  const { openBag } = useShell();

  const variant = useMemo(
    (): Variant =>
      variants.find((item) =>
        item.options.every((option) => selected[option.name] === option.value),
      ) ?? initial,
    [variants, selected, initial],
  );
  const breakdown = variant.breakdown;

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
    try {
      await add(variant.id, 1);
      openBag();
    } catch (error) {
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
  const metalLabel = product.spec.metal
    ? `${purity} ${product.spec.metal === 'gold' ? `${colour} gold` : product.spec.metal}`
        .replace(/\s+/g, ' ')
        .trim()
    : 'Metal';
  const variantLabel =
    variant.title !== 'Default Title' ? variant.title : undefined;
  const stone = product.spec.stones[0];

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
        {gallery.map((image, index): ReactElement => (
          <figure
            key={image.url}
            className={index === 0 ? 'is-lead' : undefined}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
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
          {variant.mode === 'buy' && (
            <button
              type="button"
              className="ah-button ah-button--block"
              disabled={adding}
              onClick={() => void addToBag()}
            >
              {adding ? 'Adding…' : 'Add to bag'}
            </button>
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
              metalLabel={metalLabel}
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
      </div>

      <Reviews productId={product.id} productTitle={product.title} />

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
