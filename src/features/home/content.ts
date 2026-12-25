/** Content layer: Araaha homepage copy, drawn from the client's brand-story form (16 Dec 2026). */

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
  'Princess',
  'Emerald',
  'Radiant',
  'Heart',
  'Cushion',
  'Pear',
  'Marquise',
  'Asscher',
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
 * Explore by category: a still grid of the pieces worn, one card per Shopify collection (`handle`).
 * The photos are generated stand-ins (Higgsfield) until the shop photographs its own pieces; no faces, by request.
 */
export const CATEGORY_TILES = [
  {
    label: 'Rings',
    handle: 'rings',
    note: 'Bands, solitaires, stackables',
    image: '/images/home/rings-editorial.webp',
    alt: 'A hand resting on a bare shoulder, wearing a gold cluster ring of oval and pear diamonds, against blush pink.',
  },
  {
    label: 'Earrings',
    handle: 'earrings',
    note: 'Studs, drops, hoops',
    image: '/images/home/earrings-worn.webp',
    alt: 'An ear wearing a gold huggie hoop with a pear diamond drop.',
  },
  {
    label: 'Pendants',
    handle: 'pendants',
    note: 'Everyday to occasion',
    image: '/images/home/pendants-worn.webp',
    alt: 'A round diamond solitaire pendant on a fine gold chain, worn over an open linen collar.',
  },
  {
    label: 'Bracelets',
    handle: 'bracelets',
    note: 'Chains, cuffs, tennis',
    image: '/images/home/bracelets-editorial.webp',
    alt: 'A hand holding blue hydrangeas, wearing a diamond tennis bracelet and two thin gold bangles.',
  },
  {
    label: 'Wristwear',
    handle: 'wristwear',
    note: 'Cuffs, bangles, stacks',
    image: '/images/home/wristwear-worn.webp',
    alt: 'A wrist resting on the shoulder, stacked with an open gold cuff, a gold link chain and a slim diamond bangle.',
  },
  {
    label: 'Necklaces',
    handle: 'necklaces',
    note: 'Fine and layered chains',
    image: '/images/home/necklaces-worn.webp',
    alt: 'Two layered gold chains at the collarbone, one with a round diamond solitaire, one with a pear diamond drop.',
  },
] as const;
export type CategoryTile = (typeof CATEGORY_TILES)[number];

/**
 * The gift box: two crimson boxes, closed and open, with the shopper's note shown on the card in the open lid.
 * The copy promises only what the site does: the note waits in the bag and reaches the order. Add gifting promises
 * (gift wrap, a handwritten card, no price in the box) only once the client confirms them.
 * The photos are generated stand-ins; Araaha has no box of its own yet.
 */
export const GIFT_BOX = {
  title: 'Say the thing you never say',
  body: 'Write it now and choose the piece after. Your note waits in your bag and reaches us with your order.',
  fieldLabel: 'Your note',
  savedLabel: 'Saved for checkout',
  /** Shown faintly on the card until the shopper writes their own, so the empty card reads as an invitation. */
  sampleNote: 'For your first promotion.\nProud of you, always.',
  action: { label: 'Choose the gift', href: '/collections/gifts' },
  image: '/images/home/gift-boxes.webp',
  alt: 'Two crimson velvet boxes on white marble: one closed, stamped araaha in gold, and one open, holding gold huggie earrings with pear diamond drops and a note card in its lid.',
} as const;
