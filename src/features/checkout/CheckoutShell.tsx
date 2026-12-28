/** Presentation: the checkout's own frame. Only a way back and the wordmark, so nothing pulls the shopper away mid-order. */
'use client';

import Link from 'next/link';
import type { ReactElement, ReactNode } from 'react';

import { sans, serif, wordmark } from '@/features/shell/fonts';
import '@/features/home/home.css';
import '@/features/shell/shop.css';
import './checkout.css';
import '@/features/shell/type.css';

export function CheckoutShell({
  back,
  children,
}: {
  back: { label: string; href?: string; onClick?: () => void };
  children: ReactNode;
}): ReactElement {
  const arrow = (
    <svg viewBox="0 0 20 12" width="20" height="12" aria-hidden="true">
      <path d="M19 6H1M6 1 1 6l5 5" fill="none" stroke="currentColor" />
    </svg>
  );
  return (
    <div
      className={`ah ah-checkout ${wordmark.variable} ${sans.variable} ${serif.variable}`}
    >
      <header className="ah-checkout-head">
        {back.onClick ? (
          <button
            type="button"
            className="ah-checkout-back"
            onClick={back.onClick}
          >
            {arrow}
            <span className="ah-checkout-back-text">{back.label}</span>
          </button>
        ) : (
          <Link className="ah-checkout-back" href={back.href ?? '/'}>
            {arrow}
            <span className="ah-checkout-back-text">{back.label}</span>
          </Link>
        )}
        <Link className="ah-logo" href="/" aria-label="Araaha Jewels home">
          <span className="ah-logo-name">araaha</span>
          <span className="ah-logo-sub">Jewels</span>
        </Link>
      </header>
      <main id="main" className="ah-checkout-main">
        {children}
      </main>
    </div>
  );
}
