/** Infrastructure: transactional email through Resend's HTTP API. */
import 'server-only';

import { optionalEnv, requireEnv } from '../env';

export interface EmailAttachment {
  readonly filename: string;
  /** Base64 content. */
  readonly content: string;
}

export interface Email {
  readonly to: string | readonly string[];
  readonly subject: string;
  readonly html: string;
  readonly replyTo?: string;
  readonly attachments?: readonly EmailAttachment[];
}

export async function sendEmail(email: Email): Promise<{ id: string }> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${requireEnv('RESEND_API_KEY')}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      from: requireEnv('EMAIL_FROM'),
      to: email.to,
      subject: email.subject,
      html: email.html,
      reply_to: email.replyTo,
      attachments: email.attachments,
    }),
  });
  if (!response.ok)
    throw new Error(`Resend ${response.status}: ${await response.text()}`);
  return (await response.json()) as { id: string };
}

/** The owner's inbox for alerts, new orders and form submissions. */
export function ownerEmail(): string {
  return requireEnv('OWNER_EMAIL');
}

export function alertEmail(): string {
  return optionalEnv('ALERT_EMAIL') ?? ownerEmail();
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** A plain, readable email body: a heading, paragraphs and an optional table of rows. */
export function layout(
  title: string,
  paragraphs: readonly string[],
  rows: readonly [string, string][] = [],
): string {
  const table = rows.length
    ? `<table cellpadding="6" style="border-collapse:collapse;margin-top:16px">${rows
        .map(
          ([label, value]) =>
            `<tr><td style="color:#6b6257">${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`,
        )
        .join('')}</table>`
    : '';
  return `<div style="font-family:Georgia,serif;color:#1d1a16;max-width:560px">
  <h2 style="font-weight:400">${escapeHtml(title)}</h2>
  ${paragraphs.map((text) => `<p>${escapeHtml(text)}</p>`).join('')}
  ${table}
  <p style="color:#6b6257;margin-top:32px">Araaha Jewels</p>
</div>`;
}
