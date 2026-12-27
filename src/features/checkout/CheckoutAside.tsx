/**
 * Presentation: the checkout's side column. The gift note going with the order, where to find the family, and the
 * promises Araaha already makes. Nothing here promises what the client has not confirmed (see DESIGN.md).
 */
import Link from 'next/link';
import type { ReactElement } from 'react';

import { PROMISES } from '@/features/home/content';
import { PromiseIcon } from '@/features/home/Icons';
import { SHOWROOM } from '@/features/shell/nav';

/** `note` is null once the order is placed: the confirmation shows the note itself. */
export function CheckoutAside({ note }: { note: string | null }): ReactElement {
  return (
    <aside className="ah-checkout-aside" aria-label="About your order">
      {note !== null && (
        <section className="ah-checkout-card">
          <h3>Your note</h3>
          <div className="ah-checkout-note">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/home/gift-boxes.webp" alt="" loading="lazy" />
            {note ? (
              <p className="ah-checkout-note-text">{note}</p>
            ) : (
              <p className="ah-muted">
                Add a few words at the next step. They reach us with your order.
              </p>
            )}
          </div>
        </section>
      )}
      <section className="ah-checkout-card">
        <h3>Need a hand?</h3>
        <p className="ah-muted">
          Visit the family at the showroom, or write to us.
        </p>
        <address className="ah-checkout-address">
          <a href={SHOWROOM.mapsHref} target="_blank" rel="noreferrer">
            {SHOWROOM.lines.map((line): ReactElement => (
              <span key={line}>{line}</span>
            ))}
          </a>
        </address>
        <Link className="ah-link" href="/contact">
          Contact us
        </Link>
      </section>
      <ul className="ah-checkout-card ah-checkout-promises">
        {PROMISES.map((label, index): ReactElement => (
          <li key={label}>
            <PromiseIcon index={index} />
            <span className="ah-small">{label}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
