/** Presentation: published reviews and a form whose reviews wait for the owner's approval, folded into one product-page accordion so an empty list stays out of the way at launch. */
'use client';

import { useEffect, useState } from 'react';
import type { FormEvent, ReactElement } from 'react';

import { api } from '@/features/commerce/api';

interface Review {
  id: number;
  rating: number;
  title: string | null;
  body: string;
  author: string;
  createdAt: string;
  verified: boolean;
}

const STAR_PATH =
  'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z';

function Star({ size = 16 }: { size?: number }): ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      fill="currentColor"
    >
      <path d={STAR_PATH} />
    </svg>
  );
}

function Stars({ rating }: { rating: number }): ReactElement {
  return (
    <span className="ah-stars" role="img" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((value): ReactElement => (
        <span
          key={value}
          className={value <= Math.round(rating) ? undefined : 'ah-stars-off'}
        >
          <Star />
        </span>
      ))}
    </span>
  );
}

export function Reviews({
  productId,
  productTitle,
}: {
  productId: string;
  productTitle: string;
}): ReactElement {
  const [data, setData] = useState<{
    reviews: Review[];
    average: number;
    count: number;
  } | null>(null);
  const [writing, setWriting] = useState(false);
  const [rating, setRating] = useState(5);
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | string>(
    'idle',
  );

  useEffect((): void => {
    void api<{ reviews: Review[]; average: number; count: number }>(
      `/api/reviews?product=${encodeURIComponent(productId)}`,
    ).then((result): void => {
      setData(result.data ?? { reviews: [], average: 0, count: 0 });
    });
  }, [productId]);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setState('sending');
    const form = Object.fromEntries(
      new FormData(event.currentTarget),
    ) as Record<string, string>;
    const result = await api('/api/reviews', {
      method: 'POST',
      json: {
        product: productId,
        name: form.name,
        email: form.email,
        title: form.title || undefined,
        body: form.body,
        rating,
      },
    });
    setState(
      result.ok
        ? 'sent'
        : result.notLive
          ? 'Reviews open when the shop goes live.'
          : (result.error ?? 'Could not send your review.'),
    );
  }

  return (
    <details id="reviews" className="ah-accordion ah-reviews">
      <summary>
        <span>
          Reviews
          {data && data.count > 0 && (
            <span className="ah-reviews-summary">
              <Stars rating={data.average} />
              <span className="ah-muted">
                {data.average} ({data.count})
              </span>
            </span>
          )}
        </span>
      </summary>
      {data && data.count === 0 && (
        <p className="ah-muted ah-small">
          No reviews of the {productTitle} yet. Be the first.
        </p>
      )}
      <ul className="ah-review-list">
        {data?.reviews.map((review): ReactElement => (
          <li key={review.id}>
            <Stars rating={review.rating} />
            {review.title && <h3>{review.title}</h3>}
            <p>{review.body}</p>
            <p className="ah-muted ah-small">
              {review.author}
              {review.verified ? ', verified buyer' : ''}
            </p>
          </li>
        ))}
      </ul>
      {state === 'sent' ? (
        <p className="ah-success" role="status">
          Thank you. Your review appears once we have read it.
        </p>
      ) : writing ? (
        <form className="ah-form ah-review-form" onSubmit={submit}>
          <fieldset className="ah-rating">
            <legend>Rating</legend>
            {[1, 2, 3, 4, 5].map((value): ReactElement => (
              <button
                key={value}
                type="button"
                aria-pressed={rating >= value}
                aria-label={`${value} out of 5`}
                onClick={() => setRating(value)}
              >
                <Star size={24} />
              </button>
            ))}
          </fieldset>
          <label className="ah-field">
            <span>Name</span>
            <input name="name" required autoComplete="name" />
          </label>
          <label className="ah-field">
            <span>Email, not shown</span>
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label className="ah-field">
            <span>
              Title <span className="ah-muted">(optional)</span>
            </span>
            <input name="title" />
          </label>
          <label className="ah-field">
            <span>Your review</span>
            <textarea name="body" rows={4} minLength={10} required />
          </label>
          {state !== 'idle' && state !== 'sending' && (
            <p className="ah-alert" role="alert">
              {state}
            </p>
          )}
          <button
            type="submit"
            className="ah-button"
            disabled={state === 'sending'}
          >
            {state === 'sending' ? 'Sending…' : 'Send review'}
          </button>
        </form>
      ) : (
        <button
          type="button"
          className="ah-button ah-button--quiet"
          onClick={() => setWriting(true)}
        >
          Write a review
        </button>
      )}
    </details>
  );
}
