/** Presentation: the bag. Lines, contact for order updates, the marketing tick box, PAN above the limit, mobile OTP when the owner asks for it, then checkout. */
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { FormEvent, ReactElement } from 'react';

import { api } from '@/features/commerce/api';
import { CartError, useCart } from '@/features/commerce/use-cart';
import {
  finalGiftNote,
  GIFT_NOTE_MAX_LENGTH,
  giftNoteCharactersLeft,
} from '@/features/commerce/gift-note';
import { useGiftNote } from '@/features/commerce/use-gift-note';
import type { CheckoutBlock } from '@/features/commerce/use-cart';

import { Dialog } from './Dialog';
import { rupees } from './format';
import { startScreenChange } from './ScreenCurtain';

interface StoreRules {
  ordersPaused: boolean;
  panAbovePaise: number;
  requirePhoneOtp: boolean;
  enquireAbovePaise: number;
}

// Used until the database is connected; they match the backend defaults.
const DEFAULT_RULES: StoreRules = {
  ordersPaused: false,
  panAbovePaise: 20_000_000,
  requirePhoneOtp: false,
  enquireAbovePaise: 100_000_000,
};
const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

const EMPTY_BAG_LINKS = [
  {
    label: 'Rings',
    href: '/collections/rings',
    image: '/images/ah-rings.webp',
  },
  {
    label: 'Earrings',
    href: '/collections/earrings',
    image: '/images/ah-earrings.webp',
  },
  {
    label: 'Necklaces',
    href: '/collections/necklaces',
    image: '/images/ah-pendants.webp',
  },
  {
    label: 'Wristwear',
    href: '/collections/wristwear',
    image: '/images/ah-bangles.webp',
  },
] as const;

function blockMessage(block: CheckoutBlock, rules: StoreRules): string {
  switch (block.reason) {
    case 'orders_paused':
      return 'We are not taking orders right now. You can still enquire about any piece.';
    case 'unavailable':
      return 'Some pieces are no longer available. Remove them to continue.';
    case 'enquire_only':
      return `Pieces above ${rupees(rules.enquireAbovePaise)} are ordered with us directly. Enquire from the piece and we will call you.`;
    case 'pan_required':
      return `Orders of ${rupees(block.thresholdPaise ?? rules.panAbovePaise)} and above need your PAN.`;
    case 'phone_unverified':
      return 'Verify your mobile number to continue.';
    case 'not_live':
      return 'Checkout opens when the shop goes live.';
    case 'empty':
      return 'Your bag is empty.';
    default:
      return 'Checkout could not start. Please try again.';
  }
}

export function BagDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}): ReactElement {
  const { cart, setQuantity, remove, saveDetails, checkout } = useCart();
  const router = useRouter();
  /** Until Shopify is connected, Checkout opens the preview checkout instead of saying "not live". */
  function openPreview(): void {
    startScreenChange('/checkout');
    onClose();
    router.push('/checkout');
  }
  const [rules, setRules] = useState<StoreRules>(DEFAULT_RULES);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [pan, setPan] = useState('');
  const [panName, setPanName] = useState('');
  const [otpState, setOtpState] = useState<'idle' | 'sent' | 'verified'>(
    'idle',
  );
  const [code, setCode] = useState('');
  const [giftNote, setGiftNote] = useGiftNote();
  const [messages, setMessages] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect((): void => {
    if (!open) return;
    void api<StoreRules>('/api/store').then((result): void => {
      if (result.data) setRules(result.data);
    });
  }, [open]);

  const needsPan = cart.totalPaise >= rules.panAbovePaise;

  async function change(action: () => Promise<unknown>): Promise<void> {
    setMessages([]);
    try {
      await action();
    } catch (error) {
      setMessages([
        error instanceof CartError ? error.message : 'Could not update the bag',
      ]);
    }
  }

  async function sendCode(): Promise<void> {
    const result = await api('/api/otp/send', {
      method: 'POST',
      json: { phone },
    });
    if (result.ok) setOtpState('sent');
    setMessages(
      result.ok
        ? []
        : [
            result.notLive
              ? 'Phone verification opens when the shop goes live.'
              : (result.error ?? ''),
          ],
    );
  }

  async function verifyCode(): Promise<void> {
    const result = await api('/api/otp/verify', {
      method: 'POST',
      json: { phone, code },
    });
    if (result.ok) setOtpState('verified');
    setMessages(result.ok ? [] : [result.error ?? '']);
  }

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setMessages([]);
    try {
      if (needsPan && !PAN_PATTERN.test(pan.toUpperCase())) {
        setMessages(['Enter a valid PAN, like ABCDE1234F.']);
        return;
      }
      await saveDetails({
        email: email || undefined,
        phone: phone || undefined,
        marketingConsent: consent,
        // Always sent, so clearing the note here also clears it on the order.
        giftMessage: finalGiftNote(giftNote),
        ...(needsPan
          ? { pan: pan.toUpperCase(), panName: panName || undefined }
          : {}),
      });
      const result = await checkout();
      if (
        !result.ok &&
        result.blocks.some((block) => block.reason === 'not_live')
      )
        openPreview();
      else if (!result.ok)
        setMessages(result.blocks.map((block) => blockMessage(block, rules)));
    } catch (error) {
      if (error instanceof CartError && error.notLive) {
        openPreview();
        return;
      }
      setMessages([
        error instanceof CartError
          ? error.message
          : 'Checkout could not start. Please try again.',
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} label="Your bag" variant="sheet">
      {cart.lines.length === 0 ? (
        <div className="ah-bag-empty">
          <p className="ah-bag-empty-title">Nothing here yet</p>
          <p className="ah-muted">
            Start with a category, or let us make something only you will have.
          </p>
          <ul className="ah-bag-suggestions">
            {EMPTY_BAG_LINKS.map((item): ReactElement => (
              <li key={item.label}>
                <Link href={item.href} onClick={onClose}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.image} alt="" loading="lazy" />
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="ah-bag-empty-actions">
            <Link
              className="ah-button"
              href="/collections/all"
              onClick={onClose}
            >
              Shop the collection
            </Link>
            <Link
              className="ah-button ah-button--quiet"
              href="/custom"
              onClick={onClose}
            >
              Start a custom piece
            </Link>
          </div>
        </div>
      ) : (
        <form className="ah-bag" onSubmit={submit}>
          <ul className="ah-bag-lines">
            {cart.lines.map((line): ReactElement => (
              <li key={line.id} className="ah-bag-line">
                <Link
                  href={`/products/${line.productHandle}`}
                  onClick={onClose}
                  className="ah-bag-image"
                >
                  {line.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={line.image.url} alt={line.image.altText ?? ''} />
                  )}
                </Link>
                <div className="ah-bag-info">
                  <Link
                    href={`/products/${line.productHandle}`}
                    onClick={onClose}
                  >
                    {line.productTitle}
                  </Link>
                  {line.variantTitle !== 'Default Title' && (
                    <span className="ah-muted">{line.variantTitle}</span>
                  )}
                  <div
                    className="ah-stepper"
                    aria-label={`Quantity of ${line.productTitle}`}
                  >
                    <button
                      type="button"
                      aria-label="One fewer"
                      onClick={() =>
                        void change(() =>
                          setQuantity(line.id, line.quantity - 1),
                        )
                      }
                    >
                      −
                    </button>
                    <span aria-live="polite">{line.quantity}</span>
                    <button
                      type="button"
                      aria-label="One more"
                      onClick={() =>
                        void change(() =>
                          setQuantity(line.id, line.quantity + 1),
                        )
                      }
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="ah-bag-price">
                  <span>{rupees(line.totalPaise)}</span>
                  <button
                    type="button"
                    className="ah-text-button"
                    onClick={() => void change(() => remove(line.id))}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="ah-bag-total">
            <span>Total</span>
            <span>{rupees(cart.totalPaise)}</span>
          </div>
          <p className="ah-muted ah-small">
            Includes 3% GST. Shipping is worked out at checkout.
          </p>

          <fieldset className="ah-fieldset">
            <legend>Order updates</legend>
            <label className="ah-field">
              <span>Email</span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="ah-field">
              <span>Mobile number</span>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  setOtpState('idle');
                }}
              />
            </label>
            {rules.requirePhoneOtp && (
              <div className="ah-otp">
                {otpState === 'verified' ? (
                  <p className="ah-small">Mobile number verified</p>
                ) : otpState === 'sent' ? (
                  <>
                    <label className="ah-field">
                      <span>Six-digit code</span>
                      <input
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={code}
                        onChange={(event) => setCode(event.target.value)}
                      />
                    </label>
                    <button
                      type="button"
                      className="ah-button ah-button--quiet"
                      onClick={() => void verifyCode()}
                    >
                      Verify
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="ah-button ah-button--quiet"
                    disabled={phone.length < 10}
                    onClick={() => void sendCode()}
                  >
                    Send code on WhatsApp
                  </button>
                )}
              </div>
            )}
            <label className="ah-check">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
              />
              <span>
                Send me new pieces and a reminder if I leave something in my
                bag, by email and WhatsApp
              </span>
            </label>
          </fieldset>

          <fieldset className="ah-fieldset">
            <legend>Gift note</legend>
            <label className="ah-field">
              <span>Optional. It reaches us with your order.</span>
              <textarea
                rows={3}
                maxLength={GIFT_NOTE_MAX_LENGTH}
                value={giftNote}
                aria-describedby="ah-bag-note-count"
                onChange={(event) => setGiftNote(event.target.value)}
              />
            </label>
            <p id="ah-bag-note-count" className="ah-muted ah-small">
              {giftNoteCharactersLeft(giftNote)} characters left
            </p>
          </fieldset>

          {needsPan && (
            <fieldset className="ah-fieldset">
              <legend>PAN</legend>
              <p className="ah-muted ah-small">
                Indian law asks for PAN on jewellery purchases of{' '}
                {rupees(rules.panAbovePaise)} and above.
              </p>
              <label className="ah-field">
                <span>PAN</span>
                <input
                  value={pan}
                  onChange={(event) => setPan(event.target.value.toUpperCase())}
                  maxLength={10}
                  autoCapitalize="characters"
                  pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]"
                  required
                />
              </label>
              <label className="ah-field">
                <span>Name on PAN</span>
                <input
                  value={panName}
                  onChange={(event) => setPanName(event.target.value)}
                  autoComplete="name"
                />
              </label>
            </fieldset>
          )}

          {messages.length > 0 && (
            <div className="ah-alert" role="alert">
              {messages.map((message): ReactElement => (
                <p key={message}>{message}</p>
              ))}
            </div>
          )}

          <button
            type="submit"
            className="ah-button ah-button--block"
            disabled={busy}
          >
            {busy ? 'Opening checkout…' : 'Checkout'}
          </button>
          <p className="ah-muted ah-small ah-center">
            UPI, cards, net banking, wallets and EMI through Razorpay
          </p>
        </form>
      )}
    </Dialog>
  );
}
