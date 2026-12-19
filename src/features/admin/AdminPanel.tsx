/** Presentation: the owner's panel for rates, overrides, pricing settings, pausing orders and order tools. Styled with Meta's Astryx Neutral theme. */
'use client';

import { Figtree } from 'next/font/google';
import { useCallback, useEffect, useState } from 'react';
import type { FormEvent, ReactElement, ReactNode } from 'react';

import './admin.css';

const figtree = Figtree({ subsets: ['latin'], variable: '--ax-font' });

type Metal = 'gold' | 'silver' | 'platinum';
const METALS: Metal[] = ['gold', 'silver', 'platinum'];

interface RateRow {
  rate: number;
  source: string;
  at: string;
}
interface RatesResponse {
  board: {
    effective: Partial<Record<Metal, number>>;
    lastGood: Partial<Record<Metal | 'usd_inr', RateRow>>;
    overrides: Partial<Record<Metal, RateRow & { expiresAt: string | null }>>;
  };
  log: { metal: string; ok: boolean; message: string | null; at: string }[];
}
interface Making {
  type: 'percent' | 'per_gram' | 'flat';
  value: number;
  minPaise?: number;
}
interface Settings {
  markupBps: number;
  gstBps: number;
  roundToPaise: number;
  defaultMaking: Making;
  makingByCategory: Record<string, Making>;
  stoneRates: Record<string, number>;
  ordersPaused: boolean;
  enquireAbovePaise: number;
  panAbovePaise: number;
  requirePhoneOtp: boolean;
  maxRateChangeBps: number;
  platinumPremiumBps: number;
  shipping: {
    freeAbovePaise: number;
    flatPaise: number;
    pickupPincode: string;
  };
}

const rupees = (paise?: number): string =>
  paise === undefined
    ? '—'
    : `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { 'content-type': 'application/json', ...init?.headers },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      body.error
        ? `${body.error}${body.missing ? `: ${body.missing}` : ''}`
        : `Request failed (${response.status})`,
    );
  return body as T;
}

function Shell({ children }: { children: ReactNode }): ReactElement {
  return (
    <div className={`ax ${figtree.variable}`}>
      <main className="ax-page">{children}</main>
    </div>
  );
}

export function AdminLogin(): ReactElement {
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('password');
    try {
      await call('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      window.location.reload();
    } catch (failure) {
      setError((failure as Error).message);
    }
  }
  return (
    <Shell>
      <h1>Pricing panel</h1>
      <form onSubmit={submit} className="ax-card">
        <label className="ax-field">
          Password
          <input
            className="ax-input"
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        <div className="ax-row">
          <button className="ax-button" type="submit">
            Sign in
          </button>
        </div>
        {error && (
          <p role="alert" className="ax-error">
            {error}
          </p>
        )}
      </form>
    </Shell>
  );
}

export function AdminPanel(): ReactElement {
  const [rates, setRates] = useState<RatesResponse | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (): Promise<void> => {
    try {
      const [nextRates, nextSettings] = await Promise.all([
        call<RatesResponse>('/api/admin/rates'),
        call<Settings>('/api/admin/settings'),
      ]);
      setRates(nextRates);
      setSettings(nextSettings);
    } catch (failure) {
      setStatus((failure as Error).message);
    }
  }, []);

  useEffect((): (() => void) => {
    const id = requestAnimationFrame((): void => void load());
    return (): void => cancelAnimationFrame(id);
  }, [load]);

  async function run(
    label: string,
    action: () => Promise<unknown>,
  ): Promise<void> {
    setBusy(true);
    setStatus(`${label}…`);
    try {
      const result = (await action()) as {
        push?: { variantsUpdated: number; errors: unknown[] } | null;
      };
      setStatus(
        result?.push
          ? `${label}: done. ${result.push.variantsUpdated} prices updated, ${result.push.errors.length} errors.`
          : `${label}: done.`,
      );
      await load();
    } catch (failure) {
      setStatus(`${label} failed: ${(failure as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  function saveSettings(patch: Partial<Settings>): Promise<void> {
    return run('Saving', () =>
      call('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(patch),
      }),
    );
  }

  function override(event: FormEvent<HTMLFormElement>, metal: Metal): void {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const rupeesPerGram = Number(data.get('rate'));
    if (!(rupeesPerGram > 0)) return;
    void run(`Override ${metal}`, () =>
      call('/api/admin/rates', {
        method: 'POST',
        body: JSON.stringify({
          metal,
          ratePaise: Math.round(rupeesPerGram * 100),
          note: String(data.get('note') || '') || undefined,
        }),
      }),
    );
  }

  function saveJson(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      void saveSettings({
        makingByCategory: JSON.parse(String(data.get('makingByCategory'))),
        stoneRates: JSON.parse(String(data.get('stoneRates'))),
      });
    } catch {
      setStatus('That is not valid JSON');
    }
  }

  function saveNumbers(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const number = (name: string): number => Number(data.get(name));
    void saveSettings({
      markupBps: Math.round(number('markupPercent') * 100),
      defaultMaking: {
        type: data.get('makingType') as Making['type'],
        value: number('makingValue'),
        minPaise: Math.round(number('makingMin') * 100),
      },
      enquireAbovePaise: Math.round(number('enquireAbove') * 100),
      panAbovePaise: Math.round(number('panAbove') * 100),
      maxRateChangeBps: Math.round(number('maxChange') * 100),
      platinumPremiumBps: Math.round(number('platinumPremium') * 100),
      shipping: {
        freeAbovePaise: Math.round(number('freeAbove') * 100),
        flatPaise: Math.round(number('flatShipping') * 100),
        pickupPincode: String(data.get('pickup')),
      },
    });
  }

  function orderTool(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement | null;
    const data = new FormData(event.currentTarget);
    const id = String(data.get('orderId')).replace(/\D/g, '');
    if (!id) return;
    const action = submitter?.value;
    if (action === 'invoice' || action === 'packing-slip') {
      window.open(`/api/admin/orders/${id}/${action}`, '_blank');
      return;
    }
    if (action === 'ship')
      void run('Booking Shiprocket', () =>
        call(`/api/admin/orders/${id}/ship`, { method: 'POST', body: '{}' }),
      );
    if (action === 'in_making')
      void run('Sending "being made"', () =>
        call(`/api/admin/orders/${id}/stage`, {
          method: 'POST',
          body: JSON.stringify({
            stage: 'in_making',
            days: Number(data.get('days')) || undefined,
          }),
        }),
      );
    if (action === 'part')
      void run('Creating payment link', async () => {
        const link = await call<{ shortUrl: string }>(
          `/api/admin/orders/${id}/part-payment`,
          {
            method: 'POST',
            body: JSON.stringify({ amountRupees: Number(data.get('amount')) }),
          },
        );
        setStatus(`Payment link: ${link.shortUrl}`);
        return {};
      });
  }

  return (
    <Shell>
      <div className="ax-bar">
        <h1>Pricing panel</h1>
        <button
          className="ax-button ax-button--quiet"
          type="button"
          onClick={() =>
            void call('/api/admin/logout', { method: 'POST' }).then(() =>
              window.location.reload(),
            )
          }
        >
          Sign out
        </button>
      </div>
      <p aria-live="polite" className="ax-status">
        {status}
      </p>

      {settings && (
        <section className="ax-card" aria-label="Orders and checkout">
          <div className="ax-row">
            <h2>
              {settings.ordersPaused ? 'Orders are paused' : 'Orders are open'}
            </h2>
            <button
              className={
                settings.ordersPaused
                  ? 'ax-button'
                  : 'ax-button ax-button--quiet'
              }
              type="button"
              disabled={busy}
              onClick={() =>
                void saveSettings({ ordersPaused: !settings.ordersPaused })
              }
            >
              {settings.ordersPaused ? 'Resume orders' : 'Pause orders'}
            </button>
          </div>
          <label className="ax-field ax-field--inline">
            <input
              type="checkbox"
              checked={settings.requirePhoneOtp}
              onChange={(event) =>
                void saveSettings({ requirePhoneOtp: event.target.checked })
              }
            />
            Ask for mobile OTP at checkout
          </label>
        </section>
      )}

      <section className="ax-card" aria-labelledby="ax-rates">
        <div className="ax-bar">
          <h2 id="ax-rates">Rates per gram of fine metal</h2>
          <div className="ax-row">
            <button
              className="ax-button"
              type="button"
              disabled={busy}
              onClick={() =>
                void run('Refreshing rates', () =>
                  call('/api/admin/refresh', { method: 'POST' }),
                )
              }
            >
              Refresh now
            </button>
            <button
              className="ax-button ax-button--quiet"
              type="button"
              disabled={busy}
              onClick={() =>
                void run('Pushing prices', () =>
                  call('/api/admin/refresh?push=only', { method: 'POST' }),
                )
              }
            >
              Push prices only
            </button>
          </div>
        </div>
        <div>
          {METALS.map((metal) => {
            const good = rates?.board.lastGood[metal];
            const active = rates?.board.overrides[metal];
            return (
              <div key={metal} className="ax-rate">
                <span className="ax-metal">{metal}</span>
                <span className="ax-figure">
                  {rupees(rates?.board.effective[metal])}
                </span>
                <span className="ax-secondary ax-small">
                  {active
                    ? `Override (${active.source})`
                    : good
                      ? `${good.source}, ${new Date(good.at).toLocaleString('en-IN')}`
                      : 'No reading yet'}
                </span>
                <form
                  className="ax-rate-form"
                  onSubmit={(event) => override(event, metal)}
                >
                  <input
                    className="ax-input ax-input--narrow"
                    name="rate"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="₹ per g"
                    aria-label={`${metal} override rate`}
                  />
                  <input
                    className="ax-input ax-input--mid"
                    name="note"
                    placeholder="Note"
                    aria-label="Note"
                  />
                  <button
                    className="ax-button ax-button--quiet"
                    type="submit"
                    disabled={busy}
                  >
                    Override
                  </button>
                  {active && (
                    <button
                      className="ax-button ax-button--quiet"
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void run(`Clear ${metal}`, () =>
                          call('/api/admin/rates', {
                            method: 'DELETE',
                            body: JSON.stringify({ metal }),
                          }),
                        )
                      }
                    >
                      Clear
                    </button>
                  )}
                </form>
              </div>
            );
          })}
        </div>
        <p className="ax-secondary ax-small">
          US dollar in rupees: {rupees(rates?.board.lastGood.usd_inr?.rate)}
        </p>
        <details>
          <summary>Recent feed log</summary>
          <ul className="ax-log">
            {rates?.log.map((entry, index) => (
              <li key={index} className={entry.ok ? undefined : 'ax-error'}>
                {new Date(entry.at).toLocaleString('en-IN')}, {entry.metal}:{' '}
                {entry.message}
              </li>
            ))}
          </ul>
        </details>
      </section>

      {settings && (
        <section className="ax-card" aria-labelledby="ax-pricing">
          <h2 id="ax-pricing">Pricing</h2>
          <form onSubmit={saveNumbers} className="ax-stack">
            <div className="ax-row">
              <label className="ax-field">
                Markup %
                <input
                  className="ax-input ax-input--narrow"
                  name="markupPercent"
                  type="number"
                  step="0.01"
                  defaultValue={settings.markupBps / 100}
                />
              </label>
              <label className="ax-field">
                Making charge
                <select
                  className="ax-select"
                  name="makingType"
                  defaultValue={settings.defaultMaking.type}
                >
                  <option value="percent">
                    Basis points of metal (1200 = 12%)
                  </option>
                  <option value="per_gram">Paise per gram</option>
                  <option value="flat">Flat paise</option>
                </select>
              </label>
              <label className="ax-field">
                Value
                <input
                  className="ax-input ax-input--narrow"
                  name="makingValue"
                  type="number"
                  defaultValue={settings.defaultMaking.value}
                />
              </label>
              <label className="ax-field">
                Minimum ₹
                <input
                  className="ax-input ax-input--narrow"
                  name="makingMin"
                  type="number"
                  defaultValue={(settings.defaultMaking.minPaise ?? 0) / 100}
                />
              </label>
            </div>
            <div className="ax-row">
              <label className="ax-field">
                Enquire above ₹
                <input
                  className="ax-input ax-input--mid"
                  name="enquireAbove"
                  type="number"
                  defaultValue={settings.enquireAbovePaise / 100}
                />
              </label>
              <label className="ax-field">
                Ask PAN from ₹
                <input
                  className="ax-input ax-input--mid"
                  name="panAbove"
                  type="number"
                  defaultValue={settings.panAbovePaise / 100}
                />
              </label>
              <label className="ax-field">
                Max rate jump %
                <input
                  className="ax-input ax-input--narrow"
                  name="maxChange"
                  type="number"
                  step="0.1"
                  defaultValue={settings.maxRateChangeBps / 100}
                />
              </label>
              <label className="ax-field">
                Platinum premium %
                <input
                  className="ax-input ax-input--narrow"
                  name="platinumPremium"
                  type="number"
                  step="0.1"
                  defaultValue={settings.platinumPremiumBps / 100}
                />
              </label>
            </div>
            <div className="ax-row">
              <label className="ax-field">
                Free shipping from ₹
                <input
                  className="ax-input ax-input--mid"
                  name="freeAbove"
                  type="number"
                  defaultValue={settings.shipping.freeAbovePaise / 100}
                />
              </label>
              <label className="ax-field">
                Otherwise ₹
                <input
                  className="ax-input ax-input--narrow"
                  name="flatShipping"
                  type="number"
                  defaultValue={settings.shipping.flatPaise / 100}
                />
              </label>
              <label className="ax-field">
                Pickup pin code
                <input
                  className="ax-input ax-input--narrow"
                  name="pickup"
                  defaultValue={settings.shipping.pickupPincode}
                />
              </label>
            </div>
            <div className="ax-row">
              <button className="ax-button" type="submit" disabled={busy}>
                Save and reprice
              </button>
            </div>
          </form>
          <form onSubmit={saveJson} className="ax-stack">
            <label className="ax-field">
              Stone rates, paise per carat, keyed &quot;type&quot; or
              &quot;type:quality&quot;
              <textarea
                className="ax-textarea"
                name="stoneRates"
                defaultValue={JSON.stringify(settings.stoneRates, null, 2)}
              />
            </label>
            <label className="ax-field">
              Making charge by product type, e.g.{' '}
              {'{"Rings": {"type": "percent", "value": 1400}}'}
              <textarea
                className="ax-textarea"
                name="makingByCategory"
                defaultValue={JSON.stringify(
                  settings.makingByCategory,
                  null,
                  2,
                )}
              />
            </label>
            <div className="ax-row">
              <button className="ax-button" type="submit" disabled={busy}>
                Save and reprice
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="ax-card" aria-labelledby="ax-orders">
        <h2 id="ax-orders">Orders</h2>
        <form onSubmit={orderTool} className="ax-stack">
          <label className="ax-field">
            Shopify order id, the number in the admin URL
            <input className="ax-input" name="orderId" required />
          </label>
          <div className="ax-row">
            <button
              className="ax-button ax-button--quiet"
              type="submit"
              value="invoice"
            >
              GST invoice
            </button>
            <button
              className="ax-button ax-button--quiet"
              type="submit"
              value="packing-slip"
            >
              Packing slip
            </button>
            <button
              className="ax-button ax-button--quiet"
              type="submit"
              value="ship"
              disabled={busy}
            >
              Book Shiprocket
            </button>
          </div>
          <div className="ax-row">
            <input
              className="ax-input ax-input--narrow"
              name="days"
              type="number"
              placeholder="Days"
              aria-label="Days to make"
            />
            <button
              className="ax-button ax-button--quiet"
              type="submit"
              value="in_making"
              disabled={busy}
            >
              Send &quot;being made&quot;
            </button>
            <input
              className="ax-input ax-input--mid"
              name="amount"
              type="number"
              placeholder="₹ amount"
              aria-label="Part payment amount"
            />
            <button
              className="ax-button ax-button--quiet"
              type="submit"
              value="part"
              disabled={busy}
            >
              Part-payment link
            </button>
          </div>
        </form>
      </section>
    </Shell>
  );
}
