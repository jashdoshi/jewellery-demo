/** Data layer: products, collections, search and filters from the Storefront API, mapped to one product shape. */
import 'server-only';

import {
  METAFIELD_NAMESPACE,
  parseProductSpec,
  PRODUCT_METAFIELDS,
} from '@/features/catalog';
import type { ProductSpec } from '@/features/catalog';
import { decimalToPaise } from '@/features/pricing';

import { storefront } from './client';

const IDENTIFIERS = PRODUCT_METAFIELDS.map(
  (field): string =>
    `{namespace: "${METAFIELD_NAMESPACE}", key: "${field.key}"}`,
).join(', ');

export const PRODUCT_FRAGMENT = /* GraphQL */ `
  fragment StoreProduct on Product {
    id
    handle
    title
    description
    descriptionHtml
    productType
    vendor
    tags
    availableForSale
    onlineStoreUrl
    seo { title description }
    featuredImage { url altText width height }
    images(first: 12) { nodes { url altText width height } }
    priceRange { minVariantPrice { amount } maxVariantPrice { amount } }
    options { name optionValues { name } }
    metafields(identifiers: [${IDENTIFIERS}]) { key value }
    variants(first: 100) {
      nodes {
        id
        title
        sku
        availableForSale
        currentlyNotInStock
        quantityAvailable
        price { amount }
        compareAtPrice { amount }
        selectedOptions { name value }
        image { url altText }
      }
    }
  }
`;

interface RawProduct {
  id: string;
  handle: string;
  title: string;
  description: string;
  descriptionHtml: string;
  productType: string;
  vendor: string;
  tags: string[];
  availableForSale: boolean;
  seo: { title: string | null; description: string | null };
  featuredImage: Image | null;
  images: { nodes: Image[] };
  priceRange: {
    minVariantPrice: { amount: string };
    maxVariantPrice: { amount: string };
  };
  options: { name: string; optionValues: { name: string }[] }[];
  metafields: ({ key: string; value: string } | null)[];
  variants: {
    nodes: {
      id: string;
      title: string;
      sku: string | null;
      availableForSale: boolean;
      currentlyNotInStock: boolean;
      quantityAvailable: number | null;
      price: { amount: string };
      compareAtPrice: { amount: string } | null;
      selectedOptions: { name: string; value: string }[];
      image: Image | null;
    }[];
  };
}

interface Image {
  url: string;
  altText: string | null;
  width?: number;
  height?: number;
}

export interface StoreVariant {
  readonly id: string;
  readonly title: string;
  readonly sku: string | null;
  readonly availableForSale: boolean;
  readonly pricePaise: number;
  readonly compareAtPaise: number | null;
  readonly options: readonly { name: string; value: string }[];
  readonly image: Image | null;
}

export interface StoreProduct {
  readonly id: string;
  readonly handle: string;
  readonly title: string;
  readonly description: string;
  readonly descriptionHtml: string;
  readonly category: string;
  readonly tags: readonly string[];
  readonly seo: { title: string | null; description: string | null };
  readonly image: Image | null;
  readonly images: readonly Image[];
  readonly minPricePaise: number;
  readonly maxPricePaise: number;
  readonly options: readonly { name: string; values: readonly string[] }[];
  readonly spec: ProductSpec;
  readonly variants: readonly StoreVariant[];
  /** Every variant sold out. The page keeps the Enquire button in this state. */
  readonly soldOut: boolean;
}

export function mapProduct(raw: RawProduct): StoreProduct {
  const fields = Object.fromEntries(
    raw.metafields
      .filter(Boolean)
      .map((field): [string, string] => [field!.key, field!.value]),
  );
  return {
    id: raw.id,
    handle: raw.handle,
    title: raw.title,
    description: raw.description,
    descriptionHtml: raw.descriptionHtml,
    category: raw.productType,
    tags: raw.tags,
    seo: raw.seo,
    image: raw.featuredImage,
    images: raw.images.nodes,
    minPricePaise: decimalToPaise(raw.priceRange.minVariantPrice.amount),
    maxPricePaise: decimalToPaise(raw.priceRange.maxVariantPrice.amount),
    options: raw.options.map((option) => ({
      name: option.name,
      values: option.optionValues.map((value): string => value.name),
    })),
    spec: parseProductSpec(fields),
    variants: raw.variants.nodes.map((variant) => ({
      id: variant.id,
      title: variant.title,
      sku: variant.sku,
      availableForSale: variant.availableForSale,
      pricePaise: decimalToPaise(variant.price.amount),
      compareAtPaise: variant.compareAtPrice
        ? decimalToPaise(variant.compareAtPrice.amount)
        : null,
      options: variant.selectedOptions,
      image: variant.image,
    })),
    soldOut: !raw.availableForSale,
  };
}

export async function getProduct(handle: string): Promise<StoreProduct | null> {
  const data = await storefront<{ product: RawProduct | null }>(
    `${PRODUCT_FRAGMENT} query Product($handle: String!) { product(handle: $handle) { ...StoreProduct } }`,
    { handle },
    { tags: ['shopify', 'products', `product:${handle}`] },
  );
  return data.product ? mapProduct(data.product) : null;
}

// ---- Listing, filters and sorting ----

export type SortOption =
  'featured' | 'newest' | 'price-asc' | 'price-desc' | 'best-selling';

export interface ListingFilters {
  readonly category?: string;
  readonly metal?: string;
  /** Purity, e.g. 18KT. Matches the araaha.purity metafield. */
  readonly carat?: string;
  readonly colour?: string;
  readonly shape?: string;
  readonly minPricePaise?: number;
  readonly maxPricePaise?: number;
  readonly availableOnly?: boolean;
}

export interface ListingQuery extends ListingFilters {
  readonly query?: string;
  readonly collection?: string;
  readonly sort?: SortOption;
  readonly first?: number;
  readonly after?: string;
}

export interface FilterGroup {
  readonly id: string;
  readonly label: string;
  readonly values: readonly { label: string; count: number; input: string }[];
}

export interface Listing {
  readonly products: readonly StoreProduct[];
  readonly filters: readonly FilterGroup[];
  readonly pageInfo: { hasNextPage: boolean; endCursor: string | null };
  readonly title?: string;
  readonly description?: string;
}

/**
 * Storefront filters only work for metafields and options that are switched on in Shopify's
 * Search & Discovery app (Filters). Turn on: Product type, Price, Availability, and the
 * araaha metal, purity, colour and shape metafields.
 */
export function toProductFilters(
  filters: ListingFilters,
): Record<string, unknown>[] {
  const metafield = (key: string, value?: string): Record<string, unknown>[] =>
    value
      ? [{ productMetafield: { namespace: METAFIELD_NAMESPACE, key, value } }]
      : [];
  return [
    ...(filters.category ? [{ productType: filters.category }] : []),
    ...metafield('metal', filters.metal),
    ...metafield('purity', filters.carat),
    ...metafield('colour', filters.colour),
    ...metafield('shape', filters.shape),
    ...(filters.minPricePaise !== undefined ||
    filters.maxPricePaise !== undefined
      ? [
          {
            price: {
              ...(filters.minPricePaise !== undefined
                ? { min: filters.minPricePaise / 100 }
                : {}),
              ...(filters.maxPricePaise !== undefined
                ? { max: filters.maxPricePaise / 100 }
                : {}),
            },
          },
        ]
      : []),
    ...(filters.availableOnly ? [{ available: true }] : []),
  ];
}

const COLLECTION_SORT: Record<
  SortOption,
  { sortKey: string; reverse: boolean }
> = {
  featured: { sortKey: 'COLLECTION_DEFAULT', reverse: false },
  newest: { sortKey: 'CREATED', reverse: true },
  'price-asc': { sortKey: 'PRICE', reverse: false },
  'price-desc': { sortKey: 'PRICE', reverse: true },
  'best-selling': { sortKey: 'BEST_SELLING', reverse: false },
};
const SEARCH_SORT: Record<SortOption, { sortKey: string; reverse: boolean }> = {
  featured: { sortKey: 'RELEVANCE', reverse: false },
  newest: { sortKey: 'RELEVANCE', reverse: false },
  'price-asc': { sortKey: 'PRICE', reverse: false },
  'price-desc': { sortKey: 'PRICE', reverse: true },
  'best-selling': { sortKey: 'RELEVANCE', reverse: false },
};

const FILTER_FIELDS = 'filters { id label values { label count input } }';
const PAGE_FIELDS = 'pageInfo { hasNextPage endCursor }';

/** Lists products for a collection, a search, or the whole catalogue (the `all` collection Shopify creates). */
export async function listProducts(listing: ListingQuery): Promise<Listing> {
  const first = Math.min(listing.first ?? 24, 100);
  const filters = toProductFilters(listing);
  const sort = listing.sort ?? 'featured';
  if (listing.query) {
    const data = await storefront<{
      search: {
        nodes: RawProduct[];
        productFilters: FilterGroup[];
        pageInfo: Listing['pageInfo'];
      };
    }>(
      `${PRODUCT_FRAGMENT}
      query Search($query: String!, $first: Int!, $after: String, $filters: [ProductFilter!], $sortKey: SearchSortKeys, $reverse: Boolean) {
        search(query: $query, first: $first, after: $after, productFilters: $filters, sortKey: $sortKey, reverse: $reverse, types: [PRODUCT]) {
          nodes { ... on Product { ...StoreProduct } }
          productFilters { id label values { label count input } }
          ${PAGE_FIELDS}
        }
      }`,
      {
        query: listing.query,
        first,
        after: listing.after,
        filters,
        ...SEARCH_SORT[sort],
      },
      { tags: ['shopify', 'products'], revalidate: 60 },
    );
    return {
      products: data.search.nodes.map(mapProduct),
      filters: data.search.productFilters,
      pageInfo: data.search.pageInfo,
    };
  }
  const handle = listing.collection ?? 'all';
  const data = await storefront<{
    collection: {
      title: string;
      description: string;
      products: {
        nodes: RawProduct[];
        filters: FilterGroup[];
        pageInfo: Listing['pageInfo'];
      };
    } | null;
  }>(
    `${PRODUCT_FRAGMENT}
    query Collection($handle: String!, $first: Int!, $after: String, $filters: [ProductFilter!], $sortKey: ProductCollectionSortKeys, $reverse: Boolean) {
      collection(handle: $handle) {
        title
        description
        products(first: $first, after: $after, filters: $filters, sortKey: $sortKey, reverse: $reverse) {
          nodes { ...StoreProduct }
          ${FILTER_FIELDS}
          ${PAGE_FIELDS}
        }
      }
    }`,
    { handle, first, after: listing.after, filters, ...COLLECTION_SORT[sort] },
    { tags: ['shopify', 'products', `collection:${handle}`] },
  );
  if (!data.collection)
    return {
      products: [],
      filters: [],
      pageInfo: { hasNextPage: false, endCursor: null },
    };
  return {
    title: data.collection.title,
    description: data.collection.description,
    products: data.collection.products.nodes.map(mapProduct),
    filters: data.collection.products.filters,
    pageInfo: data.collection.products.pageInfo,
  };
}

export interface CollectionSummary {
  readonly handle: string;
  readonly title: string;
  readonly description: string;
  readonly image: Image | null;
  readonly updatedAt: string;
}

export async function listCollections(): Promise<readonly CollectionSummary[]> {
  const data = await storefront<{
    collections: { nodes: CollectionSummary[] };
  }>(
    `query { collections(first: 100) { nodes { handle title description updatedAt image { url altText } } } }`,
    {},
    { tags: ['shopify', 'collections'] },
  );
  return data.collections.nodes;
}

/** Every product handle with its update time, for the sitemap and the Google feed. */
export async function allProducts(): Promise<readonly StoreProduct[]> {
  const products: StoreProduct[] = [];
  let after: string | null = null;
  do {
    const data: {
      products: { nodes: RawProduct[]; pageInfo: Listing['pageInfo'] };
    } = await storefront(
      `${PRODUCT_FRAGMENT} query All($after: String) { products(first: 100, after: $after) { nodes { ...StoreProduct } ${PAGE_FIELDS} } }`,
      { after },
      { tags: ['shopify', 'products'], revalidate: 3_600 },
    );
    products.push(...data.products.nodes.map(mapProduct));
    after = data.products.pageInfo.hasNextPage
      ? data.products.pageInfo.endCursor
      : null;
  } while (after);
  return products;
}

/** Predictive search for a search-as-you-type box. */
export async function suggest(query: string): Promise<{
  products: { handle: string; title: string; image: Image | null }[];
  queries: string[];
}> {
  const data = await storefront<{
    predictiveSearch: {
      products: {
        handle: string;
        title: string;
        featuredImage: Image | null;
      }[];
      queries: { text: string }[];
    };
  }>(
    `query Suggest($query: String!) {
      predictiveSearch(query: $query, limit: 8, types: [PRODUCT, QUERY]) {
        products { handle title featuredImage { url altText } }
        queries { text }
      }
    }`,
    { query },
    { noStore: true },
  );
  return {
    products: data.predictiveSearch.products.map((product) => ({
      handle: product.handle,
      title: product.title,
      image: product.featuredImage,
    })),
    queries: data.predictiveSearch.queries.map((item): string => item.text),
  };
}
