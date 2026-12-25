/** UI adapter: the waiting gift note, shared live by every field that shows it (the homepage gift box, the bag). */
'use client';

import { useCallback, useSyncExternalStore } from 'react';

import { limitGiftNote, readGiftNote, writeGiftNote } from './gift-note';
import type { NoteStore } from './gift-note';

const listeners = new Set<() => void>();
let snapshot: string | null = null;

/** Local storage can throw on access when cookies are blocked, so reaching it is guarded too. */
function browserStore(): NoteStore | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

function publish(text: string): void {
  snapshot = text;
  listeners.forEach((listener): void => listener());
}

// Another tab may change the note; follow it so two open tabs never send different notes.
function handleStorage(): void {
  publish(readGiftNote(browserStore()));
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener('storage', handleStorage);
  listeners.add(listener);
  return (): void => {
    listeners.delete(listener);
    if (listeners.size === 0)
      window.removeEventListener('storage', handleStorage);
  };
}

function getSnapshot(): string {
  if (snapshot === null) snapshot = readGiftNote(browserStore());
  return snapshot;
}

// The server never knows the note; the field fills in after hydration.
function getServerSnapshot(): string {
  return '';
}

/**
 * The note and a setter that keeps it within the bag's limit and stores it as the shopper types.
 *
 * @returns The current note, and a function to change or clear it.
 */
export function useGiftNote(): readonly [string, (text: string) => void] {
  const note = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setNote = useCallback((text: string): void => {
    const limited = limitGiftNote(text);
    writeGiftNote(browserStore(), limited);
    publish(limited);
  }, []);
  return [note, setNote] as const;
}
