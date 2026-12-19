/** UI adapter: posts a form to /api/forms/<kind> and reports sending, sent or the error to show. */
'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';

import { track } from '@/features/commerce/analytics';

export type FormState =
  | { status: 'idle' | 'sending' | 'sent' }
  | { status: 'error'; message: string; whatsapp?: string };

const FIELD_LABELS: Record<string, string> = {
  name: 'Name',
  email: 'Email',
  phone: 'Mobile',
  product: 'Piece',
  variant: 'Option',
  pieceType: 'Piece',
  metal: 'Metal',
  budget: 'Budget',
  occasionDate: 'Needed by',
  description: 'Idea',
  message: 'Message',
};

/** A wa.me link carrying what was typed, so a form that cannot send yet still reaches the shop. */
function whatsappFallback(kind: string, data: FormData): string | undefined {
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, '');
  if (!number) return undefined;
  const lines = Object.entries(FIELD_LABELS).flatMap(([key, label]) => {
    const value = data.get(key);
    return typeof value === 'string' && value.trim()
      ? [`${label}: ${value.trim()}`]
      : [];
  });
  const opening =
    kind === 'custom-piece'
      ? 'Hello, I would like a custom piece made.'
      : kind === 'enquiry'
        ? 'Hello, I have an enquiry.'
        : 'Hello,';
  return `https://wa.me/${number}?text=${encodeURIComponent([opening, ...lines].join('\n'))}`;
}

export function useFormPost(
  kind: 'contact' | 'enquiry' | 'custom-piece',
  extra: Record<string, string> = {},
): {
  state: FormState;
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
} {
  const [state, setState] = useState<FormState>({ status: 'idle' });
  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setState({ status: 'sending' });
    const data = new FormData(event.currentTarget);
    for (const [key, value] of Object.entries(extra)) data.set(key, value);
    // Photos need multipart; everything else goes as JSON.
    const hasFiles = [...data.values()].some(
      (value) => typeof value !== 'string' && value.size > 0,
    );
    const body = hasFiles
      ? data
      : JSON.stringify(
          Object.fromEntries(
            [...data.entries()].filter(
              ([, value]) => typeof value === 'string' && value !== '',
            ),
          ),
        );
    try {
      const response = await fetch(`/api/forms/${kind}`, {
        method: 'POST',
        headers: hasFiles ? undefined : { 'content-type': 'application/json' },
        body,
      });
      if (response.ok) {
        track('generate_lead', { form: kind });
        setState({ status: 'sent' });
        return;
      }
      const result = (await response.json().catch(() => ({}))) as {
        error?: string;
        detail?: { path: string[]; message: string }[];
      };
      const field = result.detail?.[0]?.path?.[0];
      const whatsapp =
        response.status === 503 ? whatsappFallback(kind, data) : undefined;
      setState({
        status: 'error',
        whatsapp,
        message:
          response.status === 503
            ? whatsapp
              ? 'The form opens when the shop goes live. Send it to us on WhatsApp instead; everything you typed is already in the message.'
              : 'The form opens when the shop goes live.'
            : field
              ? `Please check your ${field === 'phone' ? 'mobile number' : field}.`
              : (result.error ?? 'Could not send. Please try again.'),
      });
    } catch {
      setState({
        status: 'error',
        message: 'You seem to be offline. Please try again.',
      });
    }
  }
  return { state, onSubmit };
}
