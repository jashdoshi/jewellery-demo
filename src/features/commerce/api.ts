/** UI adapter: one way to call the backend. A 503 means that service's keys are not set yet, which the UI shows as "opens at launch". */
'use client';

export interface ApiResult<T> {
  readonly ok: boolean;
  readonly status: number;
  readonly data: T | null;
  readonly error: string | null;
  /** The service behind this call is not configured yet. */
  readonly notLive: boolean;
}

export async function api<T>(
  url: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<ApiResult<T>> {
  const { json, ...rest } = init;
  try {
    const response = await fetch(url, {
      ...rest,
      headers:
        json !== undefined
          ? { 'content-type': 'application/json', ...rest.headers }
          : rest.headers,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
    const body = (await response.json().catch(() => null)) as
      (T & { error?: string }) | null;
    return {
      ok: response.ok,
      status: response.status,
      data: response.ok ? body : null,
      error: response.ok
        ? null
        : (body?.error ?? 'Something went wrong. Please try again'),
      notLive: response.status === 503,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: 'You seem to be offline',
      notLive: false,
    };
  }
}

export const NOT_LIVE_MESSAGE = 'This opens when the shop goes live.';
