/** Infrastructure: shared response shapes, error mapping and request guards for route handlers. */
import 'server-only';

import { timingSafeEqual } from 'node:crypto';
import { ZodError } from 'zod';

import { NotConfiguredError } from './env';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly detail?: unknown,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export function json(body: unknown, init?: ResponseInit): Response {
  return Response.json(body, init);
}

/** Maps known failures to status codes so every route answers the same way. */
export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError)
    return json(
      { error: error.message, detail: error.detail },
      { status: error.status },
    );
  if (error instanceof ZodError)
    return json(
      { error: 'Invalid request', detail: error.issues },
      { status: 400 },
    );
  if (error instanceof NotConfiguredError)
    return json(
      { error: 'Service not configured', missing: error.variable },
      { status: 503 },
    );
  // eslint-disable-next-line no-console
  console.error(error);
  return json({ error: 'Something went wrong' }, { status: 500 });
}

/** Wraps a handler so thrown errors become JSON responses. */
export function route<A extends unknown[]>(
  handler: (...args: A) => Promise<Response>,
): (...args: A) => Promise<Response> {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Scheduled jobs call public paths, so each one checks the shared CRON_SECRET. */
export function assertCron(request: Request): void {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get('authorization') ?? '';
  if (!secret || !safeEqual(header, `Bearer ${secret}`))
    throw new HttpError(401, 'Unauthorized');
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, 'Expected a JSON body');
  }
}
