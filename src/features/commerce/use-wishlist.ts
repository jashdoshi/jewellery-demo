/** UI adapter: the wishlist, shared across hearts on tiles and the product page. Kept in this browser until the backend is connected. */
'use client';

import { useCallback, useSyncExternalStore } from 'react';

import { track } from './analytics';

const STORAGE_KEY = 'ah-wishlist';
let handles: readonly string[] = [];
let loaded = false;
let serverAvailable = true;
const listeners = new Set<() => void>();
const EMPTY: readonly string[] = [];

function publish(next: readonly string[]): void {
  handles = next;
  listeners.forEach((listener) => listener());
}

function readLocal(): string[] {
  try {
    return JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? '[]',
    ) as string[];
  } catch {
    return [];
  }
}

function writeLocal(next: readonly string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private windows can refuse storage; the list still works for this visit.
  }
}

async function send(method: string, handle?: string): Promise<void> {
  if (serverAvailable) {
    try {
      const response = await fetch('/api/wishlist', {
        method,
        headers: { 'content-type': 'application/json' },
        body: handle ? JSON.stringify({ handle }) : undefined,
      });
      if (response.ok)
        return publish(
          ((await response.json()) as { handles: string[] }).handles,
        );
      if (response.status !== 503) return;
    } catch {
      // Falls through to the local list.
    }
    serverAvailable = false;
  }
  const current = readLocal();
  const next = !handle
    ? current
    : method === 'DELETE'
      ? current.filter((item) => item !== handle)
      : [handle, ...current.filter((item) => item !== handle)];
  writeLocal(next);
  publish(next);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!loaded) {
    loaded = true;
    void send('GET');
  }
  return () => listeners.delete(listener);
}

export function useWishlist(): {
  handles: readonly string[];
  has: (handle: string) => boolean;
  toggle: (handle: string) => Promise<void>;
} {
  const current = useSyncExternalStore(
    subscribe,
    () => handles,
    () => EMPTY,
  );
  const has = useCallback(
    (handle: string) => current.includes(handle),
    [current],
  );
  const toggle = useCallback((handle: string) => {
    const adding = !handles.includes(handle);
    if (adding) track('add_to_wishlist', { item_id: handle });
    return send(adding ? 'POST' : 'DELETE', handle);
  }, []);
  return { handles: current, has, toggle };
}
