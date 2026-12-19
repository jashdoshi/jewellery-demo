/** Infrastructure: a daily JSON backup of the database and the Shopify catalogue to private Vercel Blob storage, kept seven days. */
import 'server-only';

import { del, list, put } from '@vercel/blob';
import { getTableName, isTable } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';

import { db, schema } from './db/client';
import { allProducts } from './shopify/catalog';

const PREFIX = 'backups/';
const KEEP_DAYS = 7;

export async function runBackup(): Promise<{
  pathname: string;
  deleted: number;
}> {
  const tables = (Object.values(schema) as unknown[]).filter(
    (value): value is PgTable => isTable(value),
  );
  const dump: Record<string, unknown> = { createdAt: new Date().toISOString() };
  for (const table of tables)
    dump[getTableName(table)] = await db().select().from(table);
  dump.shopifyProducts = await allProducts().catch((error: unknown) => ({
    error: String(error),
  }));
  const pathname = `${PREFIX}araaha-${new Date().toISOString().slice(0, 10)}.json`;
  await put(pathname, JSON.stringify(dump), {
    access: 'private',
    contentType: 'application/json',
    allowOverwrite: true,
  });
  const cutoff = Date.now() - KEEP_DAYS * 86_400_000;
  const { blobs } = await list({ prefix: PREFIX });
  const old = blobs
    .filter((blob) => blob.uploadedAt.getTime() < cutoff)
    .map((blob) => blob.url);
  if (old.length) await del(old);
  return { pathname, deleted: old.length };
}
