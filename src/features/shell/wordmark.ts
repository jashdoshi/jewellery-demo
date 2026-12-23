/** Content layer: the drawing behind the footer wordmark, and what is engraved in it. Every line repeats a fact from the story page. Units are the drawing's own, 1200 across. */

export const WORDMARK = {
  width: 1200,
  /** Just past the baseline, so the round feet of the letters show whole. */
  height: 348,
  left: 14,
  baseline: 338,
  fontSize: 430,
} as const;

export const MICRO_LINES = {
  /** Width of one repeat, height of one row and the letters' size. */
  tile: 48,
  row: 3.4,
  size: 2.2,
  stagger: 17,
  text: [
    'five generations of goldsmiths ·',
    'from Rajasthan to Mumbai, 1964 ·',
    'raah, the path · arha, worthy ·',
    'worthy of every milestone ·',
  ],
} as const;

export interface EngravedLine {
  readonly text: string;
  readonly size: number;
}

export interface EngravedMark {
  /** Centre of the letter's stem. */
  readonly x: number;
  readonly lines: readonly EngravedLine[];
}

/** Every stem is 33 units wide; the marks are centred this far down the drawing. */
export const MARK_LAYOUT = { y: 204, width: 33, leading: 1.18, margin: 5 };

const line = (text: string, size: number): EngravedLine => ({ text, size });

/** One mark in the stem of each letter. Sizes are set so every line fits its stem. */
export const ENGRAVED_MARKS: readonly EngravedMark[] = [
  {
    x: 155.5,
    lines: [
      line('Five', 9),
      line('generations', 5),
      line('of goldsmiths', 4.4),
    ],
  },
  {
    x: 264.5,
    lines: [line('Rajasthan', 5.8), line('to Mumbai', 5.4), line('1964', 9)],
  },
  { x: 516.5, lines: [line('raah', 10.5), line('the path', 6)] },
  { x: 713, lines: [line('arha', 10.5), line('worthy', 6)] },
  { x: 821.5, lines: [line('Ladhu', 8), line('Ramji', 8), line('Soni', 8)] },
  {
    x: 1131.5,
    lines: [line('Worthy', 7.4), line('of every', 6), line('milestone', 6)],
  },
];

/** Where the loupe settles: over "arha, worthy", the second half of the name. */
export const RESTING_MARK = ENGRAVED_MARKS[3];
