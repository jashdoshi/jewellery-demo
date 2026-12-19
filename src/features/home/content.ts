/** Content layer: Araaha homepage copy, drawn from the client's brand-story form (16 Dec 2026). */

export const NAME_PARTS = [
  {
    mark: 'raah',
    script: 'राह',
    meaning: 'The path',
    body: 'In Hindi, raah means path. Araaha is the path this family is taking next.',
  },
  {
    mark: 'Ra + ra',
    script: 'Rajendra and Ladhuramji',
    meaning: 'The family',
    body: 'The name carries letters from a father and a grandfather who built this house.',
  },
  {
    mark: 'arha',
    script: 'अर्ह',
    meaning: 'Worthy',
    body: 'In Sanskrit, arha means worthy, deserving, of value. So is everyone who wears it.',
  },
] as const;

export const CATEGORIES = [
  { label: 'Rings', note: 'Bands, solitaires, stackables' },
  { label: 'Earrings', note: 'Studs, drops, hoops' },
  { label: 'Pendants', note: 'Everyday to occasion' },
  { label: 'Bracelets', note: 'Chains, cuffs, tennis' },
  { label: 'Chains', note: 'Fine and layered' },
  { label: 'Bangles', note: 'Gold and silver' },
] as const;

export const LINEAGE = [
  {
    year: 'Five generations ago',
    name: 'Bhagwanji',
    body: 'Crafts and sells silver and gold jewellery in Rajasthan. The earliest name the family remembers.',
  },
  {
    year: 'Rajasthan',
    name: 'Virchandji',
    body: 'Carries the craft forward. Remembered as an exceptionally skilled craftsman.',
  },
  {
    year: '1964',
    name: 'Ladhuramji',
    body: 'A karigar who moves the family to Mumbai, makes jewels for royal families, and makes the first crown for the Shirdi Saibaba mandir.',
  },
  {
    year: '1990',
    name: 'Starting again',
    body: 'Ladhuramji passes away too early, in an accident. His children start again from nothing.',
  },
  {
    year: '1998 – 2010',
    name: 'Rajendra Soni',
    body: 'Enters loose diamonds and diamond jewellery. Soni Ladhubhai Jewellers opens in 2000, named for his father. A second showroom follows in 2010.',
  },
  {
    year: '2027',
    name: 'Araaha',
    body: 'The fifth generation takes the craft online, for a new generation and, in time, the world.',
  },
] as const;

export const PROMISES = [
  {
    title: 'Hallmarked gold',
    body: 'Every gold piece is BIS hallmarked, with its HUID number on the product page.',
  },
  {
    title: 'Certified stones',
    body: 'Diamonds come with their certificate. You see what you pay for.',
  },
  {
    title: 'A price you can read',
    body: 'Metal at today’s rate, stones, making charge and GST, broken down line by line.',
  },
  {
    title: 'Until you’re happy',
    body: 'We don’t give up on a customer until they’re fully satisfied. Ask the families who keep coming back.',
  },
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

/** Explore by category: the first four categories, each with its own photograph. */
export const CATEGORY_TILES = [
  {
    label: 'Rings',
    image: '/images/ah-rings.webp',
    alt: 'A gold solitaire ring with an oval diamond on a hand resting on cream silk.',
  },
  {
    label: 'Earrings',
    image: '/images/ah-earrings.webp',
    alt: 'A gold drop earring with a small pear diamond.',
  },
  {
    label: 'Pendants',
    image: '/images/ah-pendants.webp',
    alt: 'A fine gold chain with a round diamond pendant at the collarbone.',
  },
  {
    label: 'Bracelets',
    image: '/images/ah-bangles.webp',
    alt: 'Thin gold bangles and a diamond tennis bracelet on a wrist.',
  },
] as const;
