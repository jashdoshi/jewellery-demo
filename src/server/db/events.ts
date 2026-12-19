/** Data layer: records a delivery once so webhooks and jobs that arrive twice do their work once. */
import 'server-only';

import { db, schema } from './client';

/** Returns true the first time an id is claimed and false on every repeat. */
export async function claimEvent(id: string): Promise<boolean> {
  const rows = await db()
    .insert(schema.processedEvents)
    .values({ id })
    .onConflictDoNothing()
    .returning({ id: schema.processedEvents.id });
  return rows.length > 0;
}
