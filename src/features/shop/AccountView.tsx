/** Presentation: the signed-in customer's points and links; orders and addresses live on Shopify's account pages. */
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';

import { api } from '@/features/commerce/api';
import { rupees } from '@/features/shell/format';

interface Me {
  signedIn: boolean;
  email?: string | null;
  points?: number | null;
  accountUrl?: string | null;
}

interface Loyalty {
  balance: number;
  valuePaise: number;
  minRedeemPoints: number;
}

export function AccountView(): ReactElement {
  const [me, setMe] = useState<Me | null>(null);
  const [notLive, setNotLive] = useState(false);
  const [loyalty, setLoyalty] = useState<Loyalty | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect((): void => {
    const unavailable =
      new URLSearchParams(window.location.search).get('signin') ===
      'unavailable';
    void api<Me>('/api/account/me').then((result): void => {
      setNotLive(result.notLive || unavailable);
      setMe(result.data ?? { signedIn: false });
      if (result.data?.signedIn)
        void api<Loyalty>('/api/loyalty').then((points) =>
          setLoyalty(points.data),
        );
    });
  }, []);

  async function redeem(): Promise<void> {
    if (!loyalty) return;
    const result = await api<{ code: string }>('/api/loyalty/redeem', {
      method: 'POST',
      json: { points: loyalty.balance },
    });
    if (result.data) setCode(result.data.code);
    else setError(result.error);
  }

  if (!me) return <div className="ah-content" aria-busy="true" />;

  if (!me.signedIn)
    return (
      <div className="ah-content">
        <h1>Your account</h1>
        <p className="ah-content-lede">
          Sign in with your email to see your orders, saved pieces and points.
          We send a one-time code; there is no password.
        </p>
        {notLive ? (
          <p className="ah-muted">Accounts open when the shop goes live.</p>
        ) : (
          <a className="ah-button" href="/api/account/login?returnTo=/account">
            Sign in
          </a>
        )}
        <p>
          <Link className="ah-link" href="/wishlist">
            Your wishlist
          </Link>
        </p>
      </div>
    );

  return (
    <div className="ah-content">
      <h1>Your account</h1>
      <p className="ah-muted">{me.email}</p>
      {loyalty && (
        <section className="ah-points">
          <h2>Araaha points</h2>
          <p className="ah-points-figure">
            {loyalty.balance.toLocaleString('en-IN')}
          </p>
          <p className="ah-muted">
            Worth {rupees(loyalty.valuePaise)} off your next piece.
          </p>
          {code ? (
            <p className="ah-success">
              Your code is <strong>{code}</strong>. Enter it in your bag.
            </p>
          ) : loyalty.balance >= loyalty.minRedeemPoints ? (
            <button
              type="button"
              className="ah-button ah-button--quiet"
              onClick={() => void redeem()}
            >
              Use my points
            </button>
          ) : (
            <p className="ah-small ah-muted">
              You can use points from{' '}
              {loyalty.minRedeemPoints.toLocaleString('en-IN')}.
            </p>
          )}
          {error && <p className="ah-alert">{error}</p>}
        </section>
      )}
      <ul className="ah-link-list">
        {me.accountUrl && (
          <li>
            <a href={me.accountUrl}>Orders and addresses</a>
          </li>
        )}
        <li>
          <Link href="/wishlist">Wishlist</Link>
        </li>
        <li>
          <a href="/api/account/logout">Sign out</a>
        </li>
      </ul>
    </div>
  );
}
