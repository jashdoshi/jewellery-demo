import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  finalGiftNote,
  GIFT_NOTE_MAX_LENGTH,
  GIFT_NOTE_STORAGE_KEY,
  giftNoteCharactersLeft,
  limitGiftNote,
  readGiftNote,
  writeGiftNote,
} from './gift-note';
import type { NoteStore } from './gift-note';

function memoryStore(initial: Record<string, string> = {}): NoteStore & {
  values: Map<string, string>;
} {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key: string): string | null => values.get(key) ?? null,
    setItem: (key: string, value: string): void => {
      values.set(key, value);
    },
    removeItem: (key: string): void => {
      values.delete(key);
    },
  };
}

function refusingStore(): NoteStore {
  const refuse = (): never => {
    throw new Error('SecurityError');
  };
  return { getItem: refuse, setItem: refuse, removeItem: refuse };
}

describe('gift note', () => {
  it('should cap a long note at the length the server accepts', () => {
    const text = 'a'.repeat(GIFT_NOTE_MAX_LENGTH + 40);

    const limited = limitGiftNote(text);

    assert.equal(limited.length, GIFT_NOTE_MAX_LENGTH);
  });

  it('should drop a half emoji rather than split it at the limit', () => {
    const text = 'a'.repeat(GIFT_NOTE_MAX_LENGTH - 1) + '💛';

    const limited = limitGiftNote(text);

    assert.equal(limited, 'a'.repeat(GIFT_NOTE_MAX_LENGTH - 1));
    assert.ok(limited.length <= GIFT_NOTE_MAX_LENGTH);
  });

  it('should tidy line endings, blank lines and outer space before the order', () => {
    const text = '  For Ma,\r\n\r\n\r\n\r\nalways.  ';

    const final = finalGiftNote(text);

    assert.equal(final, 'For Ma,\n\nalways.');
  });

  it('should count the characters left and stop at zero', () => {
    const counts = [
      giftNoteCharactersLeft(''),
      giftNoteCharactersLeft('Proud of you'),
      giftNoteCharactersLeft('x'.repeat(GIFT_NOTE_MAX_LENGTH + 5)),
    ];

    assert.deepEqual(counts, [
      GIFT_NOTE_MAX_LENGTH,
      GIFT_NOTE_MAX_LENGTH - 12,
      0,
    ]);
  });

  it('should keep a note and read it back', () => {
    const store = memoryStore();

    const stored = writeGiftNote(store, 'Happy birthday');

    assert.equal(stored, true);
    assert.equal(readGiftNote(store), 'Happy birthday');
  });

  it('should clear the stored note when the field is emptied', () => {
    const store = memoryStore({ [GIFT_NOTE_STORAGE_KEY]: 'Old note' });

    writeGiftNote(store, '   ');

    assert.equal(store.values.has(GIFT_NOTE_STORAGE_KEY), false);
  });

  it('should read no note when there is no store or it refuses access', () => {
    const results = [readGiftNote(null), readGiftNote(refusingStore())];

    assert.deepEqual(results, ['', '']);
  });

  it('should report a refused write instead of throwing', () => {
    const stored = writeGiftNote(refusingStore(), 'Hello');

    assert.equal(stored, false);
  });
});
