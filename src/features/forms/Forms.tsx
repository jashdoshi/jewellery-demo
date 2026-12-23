/** Presentation: the contact, enquiry and custom-piece forms. Each emails the owner. */
'use client';

import { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';

import { Select } from '@/features/shell/Select';

import { useFormPost } from './use-form-post';
import type { FormState } from './use-form-post';

function Field({
  label,
  name,
  type = 'text',
  required = false,
  autoComplete,
  children,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  children?: ReactNode;
}): ReactElement {
  return (
    <label className="ah-field">
      <span>
        {label}
        {required && (
          <span className="ah-required" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </span>
      {children ?? (
        <input
          name={name}
          type={type}
          required={required}
          autoComplete={autoComplete}
        />
      )}
    </label>
  );
}

function ContactFields(): ReactElement {
  return (
    <>
      <Field label="Name" name="name" required autoComplete="name" />
      <Field
        label="Email"
        name="email"
        type="email"
        required
        autoComplete="email"
      />
      <Field
        label="Mobile number"
        name="phone"
        type="tel"
        required
        autoComplete="tel"
      />
      {/* People never see this; bots fill it. */}
      <input
        className="ah-visually-hidden"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
    </>
  );
}

function Status({
  state,
  sentText,
}: {
  state: FormState;
  sentText: string;
}): ReactElement | null {
  if (state.status === 'sent')
    return (
      <p className="ah-success" role="status">
        {sentText}
      </p>
    );
  if (state.status === 'error')
    return (
      <div className="ah-alert" role="alert">
        <p>{state.message}</p>
        {state.whatsapp && (
          <a
            className="ah-button ah-button--quiet"
            href={state.whatsapp}
            target="_blank"
            rel="noreferrer"
          >
            Send on WhatsApp
          </a>
        )}
      </div>
    );
  return null;
}

export function ContactForm(): ReactElement {
  const { state, onSubmit } = useFormPost('contact');
  if (state.status === 'sent')
    return (
      <Status
        state={state}
        sentText="Thank you. We will reply within a working day."
      />
    );
  return (
    <form className="ah-form" onSubmit={onSubmit}>
      <ContactFields />
      <Field label="Message" name="message" required>
        <textarea name="message" rows={5} required />
      </Field>
      <Status state={state} sentText="" />
      <button
        className="ah-button"
        type="submit"
        disabled={state.status === 'sending'}
      >
        {state.status === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}

export function EnquiryForm({
  product,
  variant,
}: {
  product: string;
  variant?: string;
}): ReactElement {
  const { state, onSubmit } = useFormPost('enquiry', {
    product,
    ...(variant ? { variant } : {}),
  });
  if (state.status === 'sent')
    return (
      <Status
        state={state}
        sentText="Thank you. We will call or write within a working day."
      />
    );
  return (
    <form className="ah-form" onSubmit={onSubmit}>
      <p className="ah-muted">
        {product}
        {variant ? `, ${variant}` : ''}
      </p>
      <ContactFields />
      <Field label="Anything we should know" name="message">
        <textarea
          name="message"
          rows={3}
          placeholder="Size, timing, a budget"
        />
      </Field>
      <Status state={state} sentText="" />
      <button
        className="ah-button"
        type="submit"
        disabled={state.status === 'sending'}
      >
        {state.status === 'sending' ? 'Sending…' : 'Send enquiry'}
      </button>
    </form>
  );
}

const PIECE_TYPES = [
  'Ring',
  'Earrings',
  'Pendant or necklace',
  'Bracelet or bangle',
  'Something else',
];
const METALS = [
  'Yellow gold',
  'Rose gold',
  'White gold',
  'Silver',
  'Platinum',
  'Not sure yet',
];

export function CustomPieceForm(): ReactElement {
  const { state, onSubmit } = useFormPost('custom-piece');
  const [pieceType, setPieceType] = useState('');
  const [metal, setMetal] = useState('');
  if (state.status === 'sent')
    return (
      <Status
        state={state}
        sentText="Thank you. A member of the family will call you within two working days."
      />
    );
  return (
    <form className="ah-form" onSubmit={onSubmit} encType="multipart/form-data">
      <ContactFields />
      <div className="ah-form-row">
        <Select
          variant="field"
          showLabel
          label="Piece"
          name="pieceType"
          placeholder="Choose"
          value={pieceType}
          options={PIECE_TYPES.map((item) => ({ value: item, label: item }))}
          onChange={setPieceType}
        />
        <Select
          variant="field"
          showLabel
          label="Metal"
          name="metal"
          placeholder="Choose"
          value={metal}
          options={METALS.map((item) => ({ value: item, label: item }))}
          onChange={setMetal}
        />
      </div>
      <div className="ah-form-row">
        <Field label="Budget" name="budget">
          <input name="budget" placeholder="₹" />
        </Field>
        <Field label="Needed by" name="occasionDate" type="date" />
      </div>
      <Field label="Tell us about it" name="description" required>
        <textarea
          name="description"
          rows={5}
          required
          placeholder="What you have in mind, who it is for, any stones you already own"
        />
      </Field>
      <Field label="Photos or sketches, up to five" name="photos">
        <input
          name="photos"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic"
          multiple
        />
      </Field>
      <Status state={state} sentText="" />
      <button
        className="ah-button"
        type="submit"
        disabled={state.status === 'sending'}
      >
        {state.status === 'sending' ? 'Sending…' : 'Send to the workshop'}
      </button>
    </form>
  );
}
