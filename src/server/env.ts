/** Infrastructure: reads secrets from the environment and names the missing one when a service is not set up yet. */
import 'server-only';

export class NotConfiguredError extends Error {
  constructor(readonly variable: string) {
    super(
      `${variable} is not set. Add it in Vercel → Settings → Environment Variables.`,
    );
    this.name = 'NotConfiguredError';
  }
}

/** Returns a required variable or throws a NotConfiguredError that routes turn into a 503. */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new NotConfiguredError(name);
  return value;
}

export function optionalEnv(name: string): string | undefined {
  return process.env[name] || undefined;
}

export function isConfigured(...names: readonly string[]): boolean {
  return names.every((name): boolean => Boolean(process.env[name]));
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://127.0.0.1:3000').replace(
    /\/$/,
    '',
  );
}
