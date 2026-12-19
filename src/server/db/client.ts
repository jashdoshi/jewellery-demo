/** Data layer: one lazily created Neon HTTP client, so routes that never touch the database never need DATABASE_URL. */
import 'server-only';

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import type { NeonHttpDatabase } from 'drizzle-orm/neon-http';

import { requireEnv } from '../env';
import * as schema from './schema';

export type Database = NeonHttpDatabase<typeof schema>;
let database: Database | undefined;

export function db(): Database {
  database ??= drizzle({ client: neon(requireEnv('DATABASE_URL')), schema });
  return database;
}

export { schema };
