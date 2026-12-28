/**
 * Data layer: a small sample catalogue, used only while Shopify is not connected so every page can be
 * reviewed. Every product is marked as a sample in the UI. Delete nothing here when going live: the
 * storefront switches to Shopify on its own once SHOPIFY_STORE_DOMAIN and SHOPIFY_STOREFRONT_TOKEN are set.
 */
import 'server-only';

import {
  parseProductSpec,
  priceInputFor,
  variantOptions,
} from '@/features/catalog';
import { calculatePrice, DEFAULT_SETTINGS } from '@/features/pricing';
import type { MetalRates, PricingSettings } from '@/features/pricing';

import type { StoreProduct, StoreVariant } from './shopify/catalog';

/** Illustrative rates, not a market quote: ₹8,000/g 24KT gold, ₹99.90/g fine silver, ₹3,000/g platinum. */
export const SAMPLE_RATES: MetalRates = {
  gold: 800_000,
  silver: 9_990,
  platinum: 300_000,
};

export const SAMPLE_SETTINGS: PricingSettings = {
  ...DEFAULT_SETTINGS,
  stoneRates: { 'lab-diamond': 3_500_000, 'lab-diamond:VS1-F': 4_000_000 },
};

interface SampleDefinition {
  readonly handle: string;
  readonly title: string;
  readonly description: string;
  readonly category: string;
  readonly tags: readonly string[];
  readonly images: readonly { url: string; altText: string }[];
  readonly fields: Readonly<Record<string, string>>;
  readonly options: readonly { name: string; values: readonly string[] }[];
  /** Variant images by option value, e.g. a colour. */
  readonly imageFor?: Readonly<Record<string, string>>;
  readonly soldOut?: boolean;
}

const RING_SIZES = [
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
  '18',
  '19',
  '20',
];
const ringWeights = (base: number): string =>
  JSON.stringify(
    Object.fromEntries(
      RING_SIZES.map((size) => [size, base + (Number(size) - 14) * 80]),
    ),
  );

// Order is the shop's "featured" order: the first four, all shot on the same grey, lead the homepage.
const SAMPLES: readonly SampleDefinition[] = [
  {
    handle: 'arc-band',
    title: 'The Arc Band',
    description:
      'A quiet curve in polished gold, 3.5 mm wide. Made to be worn every day.',
    category: 'Rings',
    tags: ['bands', 'stackables', 'gifts', 'label:Most loved'],
    images: [
      {
        url: '/images/arc-band-yellow.webp',
        altText: 'The Arc Band in yellow gold',
      },
      {
        url: '/images/arc-band-rose.webp',
        altText: 'The Arc Band in rose gold',
      },
      {
        url: '/images/arc-band-white.webp',
        altText: 'The Arc Band in white gold',
      },
    ],
    imageFor: {
      Yellow: '/images/arc-band-yellow.webp',
      Rose: '/images/arc-band-rose.webp',
      White: '/images/arc-band-white.webp',
    },
    fields: {
      metal: 'gold',
      purity: '18KT',
      weight_mg: '3400',
      size_weights: ringWeights(3_400),
      making_charge: '{"type":"percent","value":1200,"minPaise":180000}',
      stock_type: 'made_to_order',
      delivery_days: '12',
      colour: 'yellow',
    },
    options: [
      { name: 'Purity', values: ['14KT', '18KT', '22KT'] },
      { name: 'Colour', values: ['Yellow', 'Rose', 'White'] },
      { name: 'Ring size', values: RING_SIZES },
    ],
  },
  {
    handle: 'oval-solitaire-ring',
    title: 'Oval Solitaire Ring',
    description:
      'An oval lab-grown diamond on a slim 18KT band. Simple enough for every day.',
    category: 'Rings',
    tags: ['solitaires', 'lab-grown', 'label:Bestseller'],
    images: [
      {
        url: '/images/home/rings-studio.webp',
        altText: 'The Oval Solitaire Ring on its own',
      },
      {
        url: '/images/home/rings-worn.webp',
        altText: 'The Oval Solitaire Ring worn on a hand',
      },
    ],
    fields: {
      metal: 'gold',
      purity: '18KT',
      weight_mg: '2900',
      size_weights: ringWeights(2_900),
      stones:
        '[{"type":"lab-diamond","quality":"VS1-F","shape":"oval","carat":0.75,"count":1}]',
      stock_type: 'made_to_order',
      delivery_days: '14',
      shape: 'oval',
      colour: 'yellow',
    },
    options: [{ name: 'Ring size', values: RING_SIZES }],
  },
  {
    handle: 'pear-drop-earrings',
    title: 'Pear Drop Earrings',
    description:
      'Pear lab-grown diamonds that drop from small gold huggie hoops.',
    category: 'Earrings',
    tags: ['drops', 'lab-grown', 'gifts', 'label:New'],
    images: [
      {
        url: '/images/home/earrings-studio.webp',
        altText: 'A pair of gold huggie hoops with pear diamond drops',
      },
      {
        url: '/images/home/earrings-worn.webp',
        altText: 'A pear drop huggie worn at the ear',
      },
    ],
    fields: {
      metal: 'gold',
      purity: '18KT',
      weight_mg: '1800',
      stones: '[{"type":"lab-diamond","shape":"pear","carat":0.15,"count":2}]',
      stock_type: 'ready',
      delivery_days: '3',
      shape: 'pear',
      colour: 'yellow',
    },
    options: [],
    soldOut: true,
  },
  {
    handle: 'round-solitaire-pendant',
    title: 'Round Solitaire Pendant',
    description:
      'A round lab-grown diamond that sits at the collarbone, on a fine gold chain.',
    category: 'Pendants',
    tags: ['pendants', 'fine-chains', 'lab-grown'],
    images: [
      {
        url: '/images/home/pendants-studio.webp',
        altText: 'A round diamond pendant on a fine gold chain',
      },
      {
        url: '/images/home/pendants-worn.webp',
        altText: 'The round diamond pendant worn at the collarbone',
      },
    ],
    fields: {
      metal: 'gold',
      purity: '18KT',
      weight_mg: '2200',
      stones: '[{"type":"lab-diamond","shape":"round","carat":0.5,"count":1}]',
      stock_type: 'ready',
      delivery_days: '3',
      shape: 'round',
      colour: 'yellow',
    },
    options: [],
  },
  {
    handle: 'oval-solitaire-pendant',
    title: 'Oval Solitaire Pendant',
    description:
      'A one carat oval lab-grown diamond in a four-claw setting, on a fine 18KT gold chain.',
    category: 'Pendants',
    tags: ['pendants', 'lab-grown', 'solitaires', 'gifts'],
    images: [
      {
        url: '/images/ah-k2.webp',
        altText: 'The oval pendant on polished stone',
      },
      {
        url: '/images/diamond-editorial.webp',
        altText: 'The oval lab-grown diamond pendant worn on a fine gold chain',
      },
    ],
    fields: {
      metal: 'gold',
      purity: '18KT',
      weight_mg: '2600',
      stones:
        '[{"type":"lab-diamond","quality":"VS1-F","shape":"oval","carat":1,"count":1,"certificate":"IGI certified"}]',
      certificate: 'IGI certified',
      stock_type: 'ready',
      delivery_days: '3',
      shape: 'oval',
      colour: 'yellow',
    },
    options: [],
  },
  {
    handle: 'tennis-and-bangles',
    title: 'Tennis Bracelet and Bangles',
    description:
      'A lab-grown diamond tennis bracelet with two thin 22KT bangles, made to be worn together.',
    category: 'Bracelets',
    tags: ['tennis', 'bangles', 'lab-grown'],
    images: [
      {
        url: '/images/home/bracelets-studio.webp',
        altText: 'A diamond tennis bracelet with two thin gold bangles',
      },
      {
        url: '/images/home/bracelets-worn.webp',
        altText: 'The tennis bracelet and bangles worn together on a wrist',
      },
    ],
    fields: {
      metal: 'gold',
      purity: '22KT',
      weight_mg: '18000',
      stones: '[{"type":"lab-diamond","shape":"round","carat":3,"count":1}]',
      stock_type: 'made_to_order',
      delivery_days: '21',
      shape: 'round',
      colour: 'yellow',
      enquire_only: 'true',
    },
    options: [],
  },
];

function combinations(
  options: SampleDefinition['options'],
): { name: string; value: string }[][] {
  return options.reduce<{ name: string; value: string }[][]>(
    (all, option) =>
      all.flatMap((combo) =>
        option.values.map((value) => [...combo, { name: option.name, value }]),
      ),
    [[]],
  );
}

function build(
  sample: SampleDefinition,
  rates: MetalRates,
  settings: PricingSettings,
): StoreProduct {
  const spec = parseProductSpec(sample.fields);
  const variants: StoreVariant[] = combinations(sample.options).map(
    (selected, index) => {
      const input = priceInputFor(
        spec,
        variantOptions(selected),
        sample.category,
      );
      const pricePaise =
        'unpriceable' in input
          ? 0
          : calculatePrice(input, rates, settings).totalPaise;
      const colour = selected.find((option) => option.name === 'Colour')?.value;
      const image =
        colour && sample.imageFor?.[colour]
          ? {
              url: sample.imageFor[colour],
              altText: `${sample.title} in ${colour.toLowerCase()} gold`,
            }
          : null;
      return {
        id: `gid://shopify/ProductVariant/sample-${sample.handle}-${index}`,
        title:
          selected.map((option) => option.value).join(' / ') || 'Default Title',
        sku: null,
        availableForSale: !sample.soldOut,
        pricePaise,
        compareAtPaise: null,
        options: selected.length
          ? selected
          : [{ name: 'Title', value: 'Default Title' }],
        image,
      };
    },
  );
  const prices = variants.map((variant) => variant.pricePaise);
  return {
    id: `gid://shopify/Product/sample-${sample.handle}`,
    handle: sample.handle,
    title: sample.title,
    description: sample.description,
    descriptionHtml: `<p>${sample.description}</p>`,
    category: sample.category,
    tags: sample.tags,
    seo: { title: null, description: null },
    image: sample.images[0],
    images: sample.images,
    minPricePaise: Math.min(...prices),
    maxPricePaise: Math.max(...prices),
    options: sample.options,
    spec,
    variants,
    soldOut: Boolean(sample.soldOut),
  };
}

export function sampleProducts(
  rates: MetalRates = SAMPLE_RATES,
  settings: PricingSettings = SAMPLE_SETTINGS,
): StoreProduct[] {
  return SAMPLES.map((sample) => build(sample, rates, settings));
}
