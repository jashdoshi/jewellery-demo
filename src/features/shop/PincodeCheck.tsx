/** Presentation: "Deliver to" with a pin code check against the courier, and what shipping costs. */
'use client';

import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';

import { api } from '@/features/commerce/api';
import { rupees } from '@/features/shell/format';

interface Quote {
  serviceable: boolean;
  estimatedDays: number | null;
  shippingPaise: number;
}

export function PincodeCheck({
  pricePaise,
}: {
  pricePaise: number;
}): ReactElement {
  const [result, setResult] = useState<string | null>(null);

  async function check(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const pincode = String(
      new FormData(event.currentTarget).get('pincode') ?? '',
    ).trim();
    if (!/^\d{6}$/.test(pincode))
      return setResult('Pin codes have six digits.');
    const response = await api<Quote>(
      `/api/shipping/pincode?pincode=${pincode}&amount=${pricePaise / 100}`,
    );
    if (response.notLive)
      return setResult(
        'Delivery checks open when the shop goes live. We ship insured across India.',
      );
    if (!response.data) return setResult(response.error);
    const quote = response.data;
    setResult(
      quote.serviceable
        ? `We deliver to ${pincode}${quote.estimatedDays ? ` in about ${quote.estimatedDays} days after dispatch` : ''}. Shipping ${quote.shippingPaise ? rupees(quote.shippingPaise) : 'is free'}, fully insured.`
        : `Our couriers do not reach ${pincode} yet. Enquire and we will arrange delivery.`,
    );
  }

  return (
    <form className="ah-pincode" onSubmit={check}>
      <label className="ah-field">
        <span>Deliver to</span>
        <span className="ah-inline-input">
          <input
            name="pincode"
            inputMode="numeric"
            maxLength={6}
            placeholder="Pin code"
            autoComplete="postal-code"
          />
          <button type="submit" className="ah-text-button">
            Check
          </button>
        </span>
      </label>
      {result && (
        <p className="ah-small ah-muted" role="status">
          {result}
        </p>
      )}
    </form>
  );
}
