/** Content layer: Araaha homepage copy, drawn from the client's brand-story form (16 Dec 2026). */

export const CATEGORIES = [
  { label: 'Rings', note: 'Bands, solitaires, stackables' },
  { label: 'Earrings', note: 'Studs, drops, hoops' },
  { label: 'Pendants', note: 'Everyday to occasion' },
  { label: 'Bracelets', note: 'Chains, cuffs, tennis' },
  { label: 'Chains', note: 'Fine and layered' },
  { label: 'Bangles', note: 'Gold and silver' },
] as const;

/** The promise row, in the order of its icons in Icons.tsx. Only what Araaha already offers; add more once confirmed. */
export const PROMISES = [
  'Hallmarked gold',
  'Certified stones',
  'Itemised pricing',
  'Until you’re happy',
] as const;

export const SHAPES = [
  'Round',
  'Oval',
  'Pear',
  'Heart',
  'Emerald',
  'Princess',
] as const;
export type Shape = (typeof SHAPES)[number];

/** The hero film: two chained clips, upscaled, ending on the campaign photograph. `end` is the scroll share the film takes before the card exit. */
export const FILM = {
  large: '/film-1920.mp4',
  small: '/film-1280.mp4',
  poster: '/film-poster.webp',
  end: 0.86,
} as const;

/**
 * Explore by category: each tile shows the piece on its own, then worn on hover (desktop only).
 * The photos are generated stand-ins (Higgsfield) until the shop photographs its own pieces; no faces, by request.
 */
export const CATEGORY_TILES = [
  {
    label: 'Rings',
    image: '/images/home/rings-studio.webp',
    alt: 'An oval diamond solitaire on a slim yellow gold band, on a pale grey backdrop.',
    worn: '/images/home/rings-worn.webp',
  },
  {
    label: 'Earrings',
    image: '/images/home/earrings-studio.webp',
    alt: 'A pair of gold huggie hoops with pear diamond drops, on a pale grey backdrop.',
    worn: '/images/home/earrings-worn.webp',
  },
  {
    label: 'Pendants',
    image: '/images/home/pendants-studio.webp',
    alt: 'A round diamond solitaire pendant on a fine gold chain, on a pale grey backdrop.',
    worn: '/images/home/pendants-worn.webp',
  },
  {
    label: 'Bracelets',
    image: '/images/home/bracelets-studio.webp',
    alt: 'A diamond tennis bracelet beside two thin gold bangles, on a pale grey backdrop.',
    worn: '/images/home/bracelets-worn.webp',
  },
] as const;
