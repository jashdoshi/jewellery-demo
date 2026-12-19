/** Data layer: sends each customer message once and records the outcome, so retries never double-message. */
import 'server-only';

import { eq } from 'drizzle-orm';

import { db, schema } from '../db/client';

/**
 * Runs `send` unless a message with this key already went out. A failed attempt is recorded and
 * removed again so the next delivery of the same webhook can retry it.
 */
export async function sendOnce(
  key: string,
  meta: { orderId?: string; channel: 'email' | 'whatsapp'; kind: string },
  send: () => Promise<unknown>,
): Promise<'sent' | 'skipped' | 'failed'> {
  const claimed = await db()
    .insert(schema.notificationLog)
    .values({
      dedupeKey: key,
      orderId: meta.orderId,
      channel: meta.channel,
      kind: meta.kind,
      ok: false,
    })
    .onConflictDoNothing()
    .returning({ id: schema.notificationLog.id });
  if (!claimed.length) return 'skipped';
  try {
    await send();
    await db()
      .update(schema.notificationLog)
      .set({ ok: true })
      .where(eq(schema.notificationLog.dedupeKey, key));
    return 'sent';
  } catch (error) {
    await db()
      .delete(schema.notificationLog)
      .where(eq(schema.notificationLog.dedupeKey, key));
    // eslint-disable-next-line no-console
    console.error(`Notification ${key} failed`, error);
    return 'failed';
  }
}
