/** Presentation: the details step. Contact, delivery address and the gift note; payment is Shopify's, once live. */
'use client';

import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';

import {
  GIFT_NOTE_MAX_LENGTH,
  giftNoteCharactersLeft,
} from '@/features/commerce/gift-note';

import { INDIAN_STATES, validateDetails } from './checkout-details';
import type { DeliveryDetails, DeliveryField } from './checkout-details';

export type DraftDetails = Partial<Record<DeliveryField, string>>;

interface FieldSpec {
  readonly name: DeliveryField;
  readonly label: string;
  readonly type?: 'email' | 'tel' | 'text';
  readonly autoComplete: string;
  readonly inputMode?: 'numeric' | 'tel' | 'email';
  readonly optional?: boolean;
  readonly wide?: boolean;
}

const CONTACT: readonly FieldSpec[] = [
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    autoComplete: 'email',
    inputMode: 'email',
  },
  {
    name: 'phone',
    label: 'Mobile number',
    type: 'tel',
    autoComplete: 'tel-national',
    inputMode: 'tel',
  },
];

const ADDRESS: readonly FieldSpec[] = [
  { name: 'name', label: 'Full name', autoComplete: 'name', wide: true },
  {
    name: 'address',
    label: 'Flat, building and street',
    autoComplete: 'street-address',
    wide: true,
  },
  {
    name: 'landmark',
    label: 'Landmark',
    autoComplete: 'off',
    optional: true,
    wide: true,
  },
  { name: 'city', label: 'City', autoComplete: 'address-level2' },
  {
    name: 'pincode',
    label: 'Pin code',
    autoComplete: 'postal-code',
    inputMode: 'numeric',
  },
];

function Field({
  spec,
  value,
  error,
  onChange,
}: {
  spec: FieldSpec;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}): ReactElement {
  const errorId = `ah-checkout-${spec.name}-error`;
  return (
    <label className={`ah-field${spec.wide ? ' ah-checkout-wide' : ''}`}>
      <span>
        {spec.label}
        {spec.optional && <span className="ah-muted"> (optional)</span>}
      </span>
      <input
        name={spec.name}
        type={spec.type ?? 'text'}
        autoComplete={spec.autoComplete}
        inputMode={spec.inputMode}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && (
        <span id={errorId} className="ah-small ah-checkout-error">
          {error}
        </span>
      )}
    </label>
  );
}

export function DetailsStep({
  draft,
  onDraft,
  note,
  onNote,
  onPlace,
  isBusy,
}: {
  draft: DraftDetails;
  onDraft: (next: DraftDetails) => void;
  note: string;
  onNote: (next: string) => void;
  onPlace: (details: DeliveryDetails) => void;
  isBusy: boolean;
}): ReactElement {
  const [errors, setErrors] = useState<DraftDetails>({});

  function update(name: DeliveryField, value: string): void {
    onDraft({ ...draft, [name]: value });
    // A message goes as soon as the shopper starts fixing that field.
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  function submit(event: FormEvent): void {
    event.preventDefault();
    const result = validateDetails(draft);
    if (result.ok) {
      onPlace(result.details);
      return;
    }
    setErrors(result.errors);
    const first = Object.keys(result.errors)[0];
    if (first)
      document.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }

  const fields = (specs: readonly FieldSpec[]): ReactElement[] =>
    specs.map((spec): ReactElement => (
      <Field
        key={spec.name}
        spec={spec}
        value={draft[spec.name] ?? ''}
        error={errors[spec.name]}
        onChange={(value) => update(spec.name, value)}
      />
    ));

  return (
    <form className="ah-checkout-panel" onSubmit={submit} noValidate>
      <h1>Where should it go?</h1>
      <fieldset className="ah-checkout-section">
        <legend>Contact</legend>
        <div className="ah-checkout-grid">{fields(CONTACT)}</div>
      </fieldset>
      <fieldset className="ah-checkout-section">
        <legend>Delivery address</legend>
        <div className="ah-checkout-grid">
          {fields(ADDRESS)}
          <label className="ah-field">
            <span>State</span>
            <select
              name="state"
              autoComplete="address-level1"
              value={draft.state ?? ''}
              aria-invalid={errors.state ? true : undefined}
              aria-describedby={
                errors.state ? 'ah-checkout-state-error' : undefined
              }
              onChange={(event) => update('state', event.target.value)}
            >
              <option value="" disabled>
                Choose
              </option>
              {INDIAN_STATES.map((state): ReactElement => (
                <option key={state}>{state}</option>
              ))}
            </select>
            {errors.state && (
              <span
                id="ah-checkout-state-error"
                className="ah-small ah-checkout-error"
              >
                {errors.state}
              </span>
            )}
          </label>
        </div>
      </fieldset>
      <fieldset className="ah-checkout-section">
        <legend>Gift note</legend>
        <label className="ah-field">
          <span>
            A few words for them <span className="ah-muted">(optional)</span>
          </span>
          <textarea
            rows={3}
            maxLength={GIFT_NOTE_MAX_LENGTH}
            value={note}
            onChange={(event) => onNote(event.target.value)}
          />
          <span className="ah-small ah-muted">
            {giftNoteCharactersLeft(note)} characters left
          </span>
        </label>
      </fieldset>
      <fieldset className="ah-checkout-section">
        <legend>Payment</legend>
        <p className="ah-checkout-preview">
          Payment is taken on Shopify&rsquo;s secure checkout once the shop is
          live. This preview takes no payment and sends no order: your details
          stay in this browser tab.
        </p>
      </fieldset>
      <button
        type="submit"
        className="ah-button ah-button--block"
        disabled={isBusy}
      >
        {isBusy ? 'Placing your order…' : 'Place order (preview)'}
      </button>
    </form>
  );
}
