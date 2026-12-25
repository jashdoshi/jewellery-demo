/**
 * Domain: the gift note a shopper writes, often before choosing a piece. The bag only accepts a message once it
 * exists, so the note waits in the browser and reaches the order as the cart's gift message at checkout.
 * Pure functions only; the browser store is passed in, so they run under `node --test`.
 */

/** The longest note the bag accepts. The cart-details route validates against this same number. */
export const GIFT_NOTE_MAX_LENGTH = 300;

/** Where the note waits between the homepage and the bag. Versioned so a later shape can ignore old values. */
export const GIFT_NOTE_STORAGE_KEY = 'araaha:gift-note:v1';

/** The part of `Storage` the note needs, so tests can pass a plain object. */
export type NoteStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * Caps a note at the bag's limit while the shopper types. Length is counted in UTF-16 units, as the field's
 * `maxLength` and the server's check count it, so a note the field accepts is never refused at checkout; the cut
 * moves back a unit rather than split an emoji in half.
 *
 * @param text - What is in the field.
 * @returns The same text, at most {@link GIFT_NOTE_MAX_LENGTH} units long.
 */
export function limitGiftNote(text: string): string {
  if (text.length <= GIFT_NOTE_MAX_LENGTH) return text;
  const lastKept = text.charCodeAt(GIFT_NOTE_MAX_LENGTH - 1);
  const splitsPair = lastKept >= 0xd800 && lastKept <= 0xdbff;
  return text.slice(0, GIFT_NOTE_MAX_LENGTH - (splitsPair ? 1 : 0));
}

/**
 * The note as it should reach the order: line endings made uniform, runs of blank lines shortened to one,
 * outer space removed, and the length capped.
 *
 * @param text - The note as typed.
 * @returns The note to send, or an empty string when nothing was written.
 */
export function finalGiftNote(text: string): string {
  return limitGiftNote(
    text
      .replace(/\r\n?/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
  );
}

/**
 * How many characters are left, for the counter under the field, counted as the limit counts them.
 *
 * @param text - What is in the field.
 * @returns Characters remaining before the limit, never below zero.
 */
export function giftNoteCharactersLeft(text: string): number {
  return Math.max(0, GIFT_NOTE_MAX_LENGTH - text.length);
}

/**
 * Reads the waiting note. Storage can be missing or refuse access (private browsing, blocked cookies); the note
 * is a convenience, so those cases read as no note rather than an error.
 *
 * @param store - The browser store, or null where there is none.
 * @returns The note, or an empty string.
 */
export function readGiftNote(store: NoteStore | null): string {
  if (!store) return '';
  try {
    return limitGiftNote(store.getItem(GIFT_NOTE_STORAGE_KEY) ?? '');
  } catch {
    return '';
  }
}

/**
 * Saves the note, or clears it when the field is empty. A store that refuses the write leaves the note in the
 * page only, which still reaches the bag in the same visit.
 *
 * @param store - The browser store, or null where there is none.
 * @param text - The note to keep.
 * @returns True when the note was stored.
 */
export function writeGiftNote(store: NoteStore | null, text: string): boolean {
  if (!store) return false;
  try {
    if (text.trim()) store.setItem(GIFT_NOTE_STORAGE_KEY, limitGiftNote(text));
    else store.removeItem(GIFT_NOTE_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
