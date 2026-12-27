/**
 * Presentation: the preview checkout. Bag, then details, then a confirmation, over the demo bag. It takes no payment
 * and sends no order; when Shopify is connected the bag's Checkout button goes to Shopify's checkout instead.
 */
'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { ReactElement } from 'react';

import { finalGiftNote } from '@/features/commerce/gift-note';
import { useCart, useCartReady } from '@/features/commerce/use-cart';
import type { ClientCartLine } from '@/features/commerce/use-cart';
import { useGiftNote } from '@/features/commerce/use-gift-note';

import { CheckoutAside } from './CheckoutAside';
import { CHECKOUT, previewReference } from './checkout-details';
import type { CheckoutStep, DeliveryDetails } from './checkout-details';
import { CheckoutProgress } from './CheckoutProgress';
import { CheckoutShell } from './CheckoutShell';
import { DetailsStep } from './DetailsStep';
import type { DraftDetails } from './DetailsStep';
import { OrderLines, OrderTotals } from './OrderLines';

interface PlacedOrder {
  readonly reference: string;
  readonly lines: readonly ClientCartLine[];
  readonly subtotalPaise: number;
  readonly totalPaise: number;
  readonly details: DeliveryDetails;
  readonly note: string;
}

/** The draft waits in this tab's session storage, so a refresh mid-checkout keeps what was typed. */
function readDraft(): DraftDetails {
  try {
    const saved = window.sessionStorage.getItem(CHECKOUT.storageKey);
    return saved ? (JSON.parse(saved) as DraftDetails) : {};
  } catch {
    return {};
  }
}
function writeDraft(draft: DraftDetails | null): void {
  try {
    if (draft)
      window.sessionStorage.setItem(CHECKOUT.storageKey, JSON.stringify(draft));
    else window.sessionStorage.removeItem(CHECKOUT.storageKey);
  } catch {
    // Storage refused (private mode): the form still works, it just won't survive a refresh.
  }
}

function Confirmation({ order }: { order: PlacedOrder }): ReactElement {
  const { details } = order;
  return (
    <div className="ah-checkout-panel">
      <h1>Thank you, {details.name.split(' ')[0]}</h1>
      <p className="ah-checkout-reference">
        Reference <strong>{order.reference}</strong>
      </p>
      <p className="ah-checkout-preview">
        This was a preview of the checkout. Nothing was charged and no order was
        sent. Once the shop is live, this page confirms a real order and an
        email follows.
      </p>
      <OrderLines lines={order.lines} />
      <OrderTotals
        subtotalPaise={order.subtotalPaise}
        totalPaise={order.totalPaise}
      />
      <div className="ah-checkout-summary">
        <section>
          <h3>Delivering to</h3>
          <address>
            {details.name}
            <br />
            {details.address}
            {details.landmark && (
              <>
                <br />
                {details.landmark}
              </>
            )}
            <br />
            {details.city}, {details.state} {details.pincode}
          </address>
          <p className="ah-muted">
            {details.email} · {details.phone}
          </p>
        </section>
        {order.note && (
          <section>
            <h3>Your note</h3>
            <p className="ah-checkout-note-text">{order.note}</p>
          </section>
        )}
      </div>
      <Link className="ah-button" href="/collections/all">
        Continue shopping
      </Link>
    </div>
  );
}

export function CheckoutView(): ReactElement {
  const { cart, setQuantity, remove } = useCart();
  const isReady = useCartReady();
  const [note, setNote] = useGiftNote();
  const [step, setStep] = useState<CheckoutStep>('bag');
  const [draft, setDraft] = useState<DraftDetails>(() =>
    typeof window === 'undefined' ? {} : readDraft(),
  );
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState('');

  function go(next: CheckoutStep): void {
    setStep(next);
    setMessage('');
    window.scrollTo({ top: 0 });
  }

  async function change(action: () => Promise<unknown>): Promise<void> {
    setIsBusy(true);
    setMessage('');
    try {
      await action();
    } catch (error: unknown) {
      setMessage(
        error instanceof Error ? error.message : 'The bag could not change.',
      );
    } finally {
      setIsBusy(false);
    }
  }

  async function place(details: DeliveryDetails): Promise<void> {
    const order: PlacedOrder = {
      reference: previewReference(Math.random),
      lines: cart.lines,
      subtotalPaise: cart.subtotalPaise,
      totalPaise: cart.totalPaise,
      details,
      note: finalGiftNote(note),
    };
    await change(async (): Promise<void> => {
      // An order empties the bag; one line at a time, as the demo bag's route expects.
      for (const line of order.lines) await remove(line.id);
      setNote('');
      writeDraft(null);
      setPlaced(order);
      go('confirmation');
    });
  }

  const back =
    step === 'details'
      ? { label: 'Back to bag', onClick: () => go('bag') }
      : { label: 'Continue shopping', href: '/collections/all' };

  let panel: ReactElement;
  if (step === 'confirmation' && placed) {
    panel = <Confirmation order={placed} />;
  } else if (!isReady) {
    panel = <p className="ah-checkout-panel ah-muted">Opening your bag…</p>;
  } else if (cart.lines.length === 0) {
    panel = (
      <div className="ah-checkout-panel ah-checkout-empty">
        <h1>Your bag is empty</h1>
        <p className="ah-muted">
          Choose a piece and it will wait for you here.
        </p>
        <Link className="ah-button" href="/collections/all">
          Explore the collection
        </Link>
      </div>
    );
  } else if (step === 'details') {
    panel = (
      <DetailsStep
        draft={draft}
        onDraft={(next) => {
          setDraft(next);
          writeDraft(next);
        }}
        note={note}
        onNote={setNote}
        onPlace={(details) => void place(details)}
        isBusy={isBusy}
      />
    );
  } else {
    panel = (
      <div className="ah-checkout-panel">
        <h1>
          {cart.count === 1
            ? 'You have 1 piece in your bag'
            : `You have ${cart.count} pieces in your bag`}
        </h1>
        <OrderLines
          lines={cart.lines}
          controls={{
            isBusy,
            onQuantity: (line, quantity) =>
              void change(() => setQuantity(line.id, quantity)),
            onRemove: (line) => void change(() => remove(line.id)),
          }}
        />
        <OrderTotals
          subtotalPaise={cart.subtotalPaise}
          totalPaise={cart.totalPaise}
        />
        <button
          type="button"
          className="ah-button ah-button--block"
          onClick={() => go('details')}
        >
          Continue to details
        </button>
      </div>
    );
  }

  return (
    <CheckoutShell back={back}>
      <CheckoutProgress step={step} />
      {message && (
        <p className="ah-alert" role="alert">
          {message}
        </p>
      )}
      <div className="ah-checkout-layout">
        {panel}
        <CheckoutAside
          note={step === 'confirmation' ? null : finalGiftNote(note)}
        />
      </div>
    </CheckoutShell>
  );
}
