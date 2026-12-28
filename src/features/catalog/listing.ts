/** Domain layer: listing filters as URL parameters, shared by the server pages and the filter bar. */

export const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'newest', label: 'Newest' },
  { id: 'price-asc', label: 'Price, low to high' },
  { id: 'price-desc', label: 'Price, high to low' },
] as const;
export type SortId = (typeof SORTS)[number]['id'];

/** Price bands in rupees; the upper bound is exclusive. */
export const PRICE_BANDS = [
  { id: 'under-25k', label: 'Under ₹25,000', min: 0, max: 25_000 },
  { id: '25k-50k', label: '₹25,000 to ₹50,000', min: 25_000, max: 50_000 },
  { id: '50k-1l', label: '₹50,000 to ₹1 lakh', min: 50_000, max: 100_000 },
  { id: '1l-plus', label: 'Above ₹1 lakh', min: 100_000, max: undefined },
] as const;
export type PriceBandId = (typeof PRICE_BANDS)[number]['id'];

export const FILTER_KEYS = [
  'category',
  'metal',
  'carat',
  'colour',
  'shape',
  'price',
] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];

export interface ListingParams {
  readonly q?: string;
  readonly category?: string;
  readonly metal?: string;
  readonly carat?: string;
  readonly colour?: string;
  readonly shape?: string;
  readonly price?: PriceBandId;
  readonly sort: SortId;
  readonly after?: string;
}

type RawParams = Readonly<Record<string, string | string[] | undefined>>;

const first = (value: string | string[] | undefined): string | undefined =>
  (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 120) || undefined;

export function parseListingParams(raw: RawParams): ListingParams {
  const sort = first(raw.sort);
  const price = first(raw.price);
  return {
    q: first(raw.q),
    category: first(raw.category),
    metal: first(raw.metal)?.toLowerCase(),
    carat: first(raw.carat)?.toUpperCase(),
    colour: first(raw.colour)?.toLowerCase(),
    shape: first(raw.shape)?.toLowerCase(),
    price: PRICE_BANDS.some((band) => band.id === price)
      ? (price as PriceBandId)
      : undefined,
    sort: SORTS.some((option) => option.id === sort)
      ? (sort as SortId)
      : 'featured',
    after: first(raw.after),
  };
}

export function priceBand(id: PriceBandId | undefined): {
  min?: number;
  max?: number;
} {
  const band = PRICE_BANDS.find((item) => item.id === id);
  return band
    ? {
        min: band.min * 100,
        max: band.max !== undefined ? band.max * 100 : undefined,
      }
    : {};
}

/** What a product tile shows. */
export interface ProductCard {
  readonly handle: string;
  readonly title: string;
  readonly category: string;
  readonly meta: string;
  readonly image: { url: string; altText: string | null } | null;
  readonly hoverImage: { url: string; altText: string | null } | null;
  readonly pricePaise: number;
  /** More than one price across variants. */
  readonly fromPrice: boolean;
  readonly soldOut: boolean;
  readonly enquire: boolean;
  readonly stockLabel: string;
  /** A short label over the photo, such as "Most loved" (see product-label.ts); null when there is none. */
  readonly label: string | null;
}

export interface FacetOption {
  readonly value: string;
  readonly label: string;
  readonly count: number;
}

export interface ListingResult {
  readonly title: string;
  readonly description: string;
  readonly products: readonly ProductCard[];
  readonly facets: Readonly<Partial<Record<FilterKey, readonly FacetOption[]>>>;
  readonly nextCursor: string | null;
  /** True while the shop shows the sample catalogue instead of Shopify. */
  readonly sample: boolean;
}

export function titleCase(value: string): string {
  const text = value.replace(/-/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
