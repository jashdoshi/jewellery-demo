/**
 * Application layer: writes live prices onto every Shopify variant after a rate change.
 *
 * Shopify only lets a store rewrite prices during checkout on Plus (Cart Transform "update" operations),
 * so prices are written to the variants ahead of time instead. Checkout then charges exactly what the
 * product page showed. Turn on "Include tax in prices" in Shopify so the 3% GST stays inside the price.
 */
import 'server-only';

import { revalidateTag } from 'next/cache';

import {
  parseProductSpec,
  priceInputFor,
  variantOptions,
} from '@/features/catalog';
import {
  calculatePrice,
  decimalToPaise,
  paiseToDecimal,
  PricingError,
} from '@/features/pricing';
import type { MetalRates, PricingSettings } from '@/features/pricing';

import { admin, assertNoUserErrors } from '../shopify/client';
import { getSettings } from '../settings';
import { completeRates, getRateBoard } from './service';

interface AdminProductPage {
  products: {
    nodes: {
      id: string;
      handle: string;
      productType: string;
      metafields: { nodes: { key: string; value: string }[] };
      variants: {
        nodes: {
          id: string;
          price: string;
          selectedOptions: { name: string; value: string }[];
        }[];
      };
    }[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

export interface PushResult {
  readonly products: number;
  readonly variantsUpdated: number;
  readonly skipped: readonly { handle: string; reason: string }[];
  readonly errors: readonly { handle: string; error: string }[];
}

/** Prices one product's variants; returns only the variants whose price changed. */
export function repriceVariants(
  product: AdminProductPage['products']['nodes'][number],
  rates: MetalRates,
  settings: PricingSettings,
): { updates: { id: string; price: string }[]; skipped?: string } {
  const spec = parseProductSpec(
    Object.fromEntries(
      product.metafields.nodes.map((field) => [field.key, field.value]),
    ),
  );
  const updates: { id: string; price: string }[] = [];
  for (const variant of product.variants.nodes) {
    const input = priceInputFor(
      spec,
      variantOptions(variant.selectedOptions),
      product.productType,
    );
    if ('unpriceable' in input)
      return { updates: [], skipped: input.unpriceable };
    const total = calculatePrice(input, rates, settings).totalPaise;
    if (total !== decimalToPaise(variant.price))
      updates.push({ id: variant.id, price: paiseToDecimal(total) });
  }
  return { updates };
}

/**
 * Walks the whole catalogue 50 products at a time. Comfortably inside the 300 s function limit for a
 * few thousand variants; past that, switch to a Shopify bulk operation.
 */
export async function pushPrices(): Promise<PushResult> {
  const [board, settings] = await Promise.all([getRateBoard(), getSettings()]);
  const rates = completeRates(board.effective);
  if (!rates)
    throw new PricingError(
      'Some metal rates are missing; prices were not pushed',
    );
  let after: string | null = null;
  let products = 0;
  let variantsUpdated = 0;
  const skipped: { handle: string; reason: string }[] = [];
  const errors: { handle: string; error: string }[] = [];
  do {
    const page: AdminProductPage = await admin<AdminProductPage>(
      `query Products($after: String) {
        products(first: 50, after: $after) {
          nodes {
            id handle productType
            metafields(first: 30, namespace: "araaha") { nodes { key value } }
            variants(first: 100) { nodes { id price selectedOptions { name value } } }
          }
          pageInfo { hasNextPage endCursor }
        }
      }`,
      { after },
    );
    for (const product of page.products.nodes) {
      products += 1;
      try {
        const { updates, skipped: reason } = repriceVariants(
          product,
          rates,
          settings,
        );
        if (reason) skipped.push({ handle: product.handle, reason });
        if (!updates.length) continue;
        const result = await admin<{
          productVariantsBulkUpdate: {
            userErrors: { field: string[]; message: string }[];
          };
        }>(
          `mutation Reprice($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
            productVariantsBulkUpdate(productId: $productId, variants: $variants) { userErrors { field message } }
          }`,
          { productId: product.id, variants: updates },
        );
        assertNoUserErrors(
          result.productVariantsBulkUpdate.userErrors,
          `Reprice ${product.handle}`,
        );
        variantsUpdated += updates.length;
      } catch (error) {
        errors.push({
          handle: product.handle,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    after = page.products.pageInfo.hasNextPage
      ? page.products.pageInfo.endCursor
      : null;
  } while (after);
  if (variantsUpdated) revalidateTag('products', 'max');
  return { products, variantsUpdated, skipped, errors };
}
