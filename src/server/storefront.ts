/** Application layer: what the storefront pages read. Shopify when it is connected, the sample catalogue until then. */
import 'server-only';

import type {
  FacetOption,
  FilterKey,
  ListingParams,
  ListingResult,
  ProductCard,
} from '@/features/catalog/listing';
import { priceBand, titleCase } from '@/features/catalog/listing';
import { productLabel } from '@/features/catalog/product-label';
import type { MetalRates, PricingSettings } from '@/features/pricing';

import { SAMPLE_RATES, SAMPLE_SETTINGS, sampleProducts } from './demo-catalog';
import { isConfigured } from './env';
import { isEnquireOnly } from './checkout';
import { priceProduct } from './products';
import type { PricedProduct } from './products';
import { completeRates, getRateBoard } from './rates/service';
import { getSettings } from './settings';
import { getProduct, listProducts } from './shopify/catalog';
import type { StoreProduct } from './shopify/catalog';

export function shopifyLive(): boolean {
  return isConfigured('SHOPIFY_STORE_DOMAIN', 'SHOPIFY_STOREFRONT_TOKEN');
}

export interface PricingContext {
  readonly rates: MetalRates | null;
  readonly settings: PricingSettings;
  /** Rates come from the live feed, not the sample figures. */
  readonly liveRates: boolean;
}

/** Live rates and the owner's settings when the database is set up, the sample figures otherwise. */
export async function pricingContext(): Promise<PricingContext> {
  if (isConfigured('DATABASE_URL')) {
    try {
      const [board, settings] = await Promise.all([
        getRateBoard(),
        getSettings(),
      ]);
      const rates = completeRates(board.effective);
      if (rates) return { rates, settings, liveRates: true };
      return { rates: null, settings, liveRates: false };
    } catch {
      // A database outage should not take the shop down; prices fall back to what Shopify holds.
    }
  }
  return {
    rates: shopifyLive() ? null : SAMPLE_RATES,
    settings: shopifyLive() ? DEFAULT_LIVE_SETTINGS : SAMPLE_SETTINGS,
    liveRates: false,
  };
}

// Before the database exists, a connected store still needs the limits that decide Buy or Enquire.
const DEFAULT_LIVE_SETTINGS = SAMPLE_SETTINGS;

export interface ProductPageData extends PricedProduct {
  readonly sample: boolean;
  readonly liveRates: boolean;
  /** Paise per gram of 24KT gold, for the "gold today" line. */
  readonly goldRatePaise: number | null;
}

export async function findProduct(
  handle: string,
): Promise<ProductPageData | null> {
  const context = await pricingContext();
  const sample = !shopifyLive();
  const product = sample
    ? (sampleProducts(context.rates ?? SAMPLE_RATES, context.settings).find(
        (item) => item.handle === handle,
      ) ?? null)
    : await getProduct(handle);
  if (!product) return null;
  return {
    ...priceProduct(product, context.rates, context.settings),
    sample,
    liveRates: context.liveRates,
    goldRatePaise: context.rates?.gold ?? null,
  };
}

function metaLine(product: StoreProduct): string {
  const stone = product.spec.stones[0];
  const metal = product.spec.metal
    ? `${product.spec.purity ?? ''} ${product.spec.metal}`.trim()
    : '';
  const stoneText = stone
    ? stone.type === 'lab-diamond'
      ? 'Lab-grown diamond'
      : titleCase(stone.type)
    : '';
  return [stoneText, metal].filter(Boolean).join(', ');
}

export function toCard(
  product: StoreProduct,
  settings: PricingSettings,
): ProductCard {
  const days = product.spec.deliveryDays;
  return {
    handle: product.handle,
    title: product.title,
    category: product.category,
    meta: metaLine(product),
    image: product.image,
    hoverImage: product.images[1] ?? null,
    pricePaise: product.minPricePaise,
    fromPrice: product.maxPricePaise > product.minPricePaise,
    soldOut: product.soldOut,
    enquire:
      settings.ordersPaused ||
      isEnquireOnly(product.minPricePaise, settings, product.spec.enquireOnly),
    stockLabel:
      product.spec.stockType === 'made_to_order'
        ? `Made to order${days ? `, ${days} days` : ''}`
        : 'Ready to ship',
    label: productLabel(product.tags),
  };
}

const METAL_HANDLES = ['gold', 'silver', 'platinum'];
const CATEGORY_HANDLES: Readonly<Record<string, readonly string[]>> = {
  rings: ['Rings'],
  earrings: ['Earrings'],
  pendants: ['Pendants'],
  necklaces: ['Pendants', 'Necklaces', 'Chains'],
  bracelets: ['Bracelets'],
  wristwear: ['Bracelets', 'Bangles'],
};
const TITLES: Readonly<Record<string, string>> = {
  all: 'All jewellery',
  'lab-grown': 'Lab-grown diamonds',
  gifts: 'Gifts',
};

export function collectionTitle(handle: string): string {
  return TITLES[handle] ?? titleCase(handle);
}

function facet(
  products: readonly StoreProduct[],
  pick: (product: StoreProduct) => string | undefined,
  label: (value: string) => string = titleCase,
): FacetOption[] {
  const counts = new Map<string, number>();
  for (const product of products) {
    const value = pick(product);
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([value, count]) => ({ value, label: label(value), count }));
}

function facetsFor(products: readonly StoreProduct[]): ListingResult['facets'] {
  const facets: Partial<Record<FilterKey, FacetOption[]>> = {
    category: facet(
      products,
      (product) => product.category || undefined,
      (value) => value,
    ),
    metal: facet(products, (product) => product.spec.metal),
    carat: facet(
      products,
      (product) => product.spec.purity?.toUpperCase(),
      (value) => value,
    ),
    colour: facet(products, (product) => product.spec.colour),
    shape: facet(products, (product) => product.spec.shape),
  };
  return Object.fromEntries(
    Object.entries(facets).filter(
      ([, options]) =>
        options.length > 1 ||
        (options.length === 1 && options[0].count < products.length),
    ),
  );
}

/** Narrows the sample catalogue the same way Shopify's filters narrow a collection. */
function filterSample(
  products: readonly StoreProduct[],
  handle: string,
  params: ListingParams,
): StoreProduct[] {
  const { min, max } = priceBand(params.price);
  const query = params.q?.toLowerCase();
  const filtered = products.filter((product) => {
    if (handle !== 'all') {
      if (METAL_HANDLES.includes(handle)) {
        if (product.spec.metal !== handle) return false;
      } else if (handle === 'lab-grown') {
        if (!product.spec.stones.some((stone) => stone.type === 'lab-diamond'))
          return false;
      } else if (CATEGORY_HANDLES[handle]) {
        if (!CATEGORY_HANDLES[handle].includes(product.category)) return false;
      } else if (!product.tags.includes(handle)) return false;
    }
    if (
      query &&
      !`${product.title} ${product.description} ${product.category} ${product.tags.join(' ')}`
        .toLowerCase()
        .includes(query)
    )
      return false;
    if (params.category && product.category !== params.category) return false;
    if (params.metal && product.spec.metal !== params.metal) return false;
    if (params.carat && product.spec.purity?.toUpperCase() !== params.carat)
      return false;
    if (params.colour && product.spec.colour !== params.colour) return false;
    if (params.shape && product.spec.shape !== params.shape) return false;
    if (min !== undefined && product.minPricePaise < min) return false;
    if (max !== undefined && product.minPricePaise >= max) return false;
    return true;
  });
  if (params.sort === 'price-asc')
    filtered.sort((a, b) => a.minPricePaise - b.minPricePaise);
  if (params.sort === 'price-desc')
    filtered.sort((a, b) => b.minPricePaise - a.minPricePaise);
  if (params.sort === 'newest') filtered.reverse();
  return filtered;
}

/** One collection (or `all`, or a search when `params.q` is set), filtered and sorted. */
export async function findListing(
  handle: string,
  params: ListingParams,
): Promise<ListingResult> {
  const context = await pricingContext();
  const title = params.q
    ? `Results for “${params.q}”`
    : collectionTitle(handle);
  if (!shopifyLive()) {
    const all = sampleProducts(context.rates ?? SAMPLE_RATES, context.settings);
    const inCollection = filterSample(all, handle, {
      sort: 'featured',
      q: params.q,
    });
    const products = filterSample(all, handle, params);
    return {
      title,
      description: '',
      products: products.map((product) => toCard(product, context.settings)),
      facets: facetsFor(inCollection),
      nextCursor: null,
      sample: true,
    };
  }
  const { min, max } = priceBand(params.price);
  const isMetal = METAL_HANDLES.includes(handle);
  const listing = await listProducts({
    query: params.q,
    collection: params.q || isMetal ? undefined : handle,
    category: params.category,
    metal: isMetal ? handle : params.metal,
    carat: params.carat,
    colour: params.colour,
    shape: params.shape,
    minPricePaise: min,
    maxPricePaise: max,
    sort: params.sort,
    first: 24,
    after: params.after,
  });
  return {
    title: listing.title && !params.q && !isMetal ? listing.title : title,
    description: listing.description ?? '',
    products: listing.products.map((product) =>
      toCard(product, context.settings),
    ),
    facets: facetsFor(listing.products),
    nextCursor: listing.pageInfo.hasNextPage
      ? listing.pageInfo.endCursor
      : null,
    sample: false,
  };
}

/** Tiles for a list of handles, in the order given; missing products are skipped. */
export async function findCards(
  handles: readonly string[],
): Promise<ProductCard[]> {
  const context = await pricingContext();
  const products = shopifyLive()
    ? await Promise.all(
        handles.map((handle) => getProduct(handle).catch(() => null)),
      )
    : handles.map(
        (handle) =>
          sampleProducts(context.rates ?? SAMPLE_RATES, context.settings).find(
            (item) => item.handle === handle,
          ) ?? null,
      );
  return products
    .filter((product): product is StoreProduct => product !== null)
    .map((product) => toCard(product, context.settings));
}
