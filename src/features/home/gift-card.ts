/**
 * Domain: how large the note sits on the card in the gift box photo. The card is a fixed share of the photo, so
 * a short note can be set large like a written line and a long one steps down until all of it fits the paper.
 */

export type CardNoteSize = 'large' | 'medium' | 'small';

/**
 * The longest note each size holds, measured on the card at its smallest on-screen size. Past the last step the
 * note is set small; the bag's 300-character limit fits at that size.
 */
export const CARD_NOTE_STEPS: ReadonlyArray<{
  readonly upTo: number;
  readonly size: CardNoteSize;
}> = [
  { upTo: 70, size: 'large' },
  { upTo: 150, size: 'medium' },
];

/**
 * Picks the size for a note of this length.
 *
 * @param length - The note's length, as the field counts it.
 * @returns The size class for the card.
 */
export function cardNoteSize(length: number): CardNoteSize {
  return (
    CARD_NOTE_STEPS.find((step): boolean => length <= step.upTo)?.size ??
    'small'
  );
}
