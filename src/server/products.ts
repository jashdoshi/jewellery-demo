/** Application layer: a product with its live price breakup and what the page should offer: Buy, Enquire, or sold out with Enquire. */
import 'server-only';

import { priceInputFor, variantOptions } from '@/features/catalog';
import { calculatePrice, PricingError } from '@/features/pricing';
import type { PriceBreakdown, PricingSettings } from '@/features/pricing';

import { isEnquireOnly } from './checkout';
import { completeRates, getRateBoard } from './rates/service';
import { getSettings } from './settings';
import type { StoreProduct } from './shopify/catalog';

export type PurchaseMode = 'buy' | 'enquire' | 'sold_out';

export interface PricedVariant {
  readonly id: string;
  readonly title: string;
  readonly options: readonly { name: string; value: string }[];
  /** What checkout will charge: the price last pushed to Shopify. */
  readonly pricePaise: number;
  /** The breakup at today's rates. Matches pricePaise once the latest push has run. */
  readonly breakdown: PriceBreakdown | null;
  readonly mode: PurchaseMode;
}

export interface PricedProduct {
  readonly product: StoreProduct;
  readonly variants: readonly PricedVariant[];
  readonly availability: {
    readonly stockType: 'ready' | 'made_to_order';
    readonly deliveryDays: number | null;
    readonly label: string;
  };
  readonly ordersPaused: boolean;
}

function availabilityLabel(
  stockType: 'ready' | 'made_to_order',
  days: number | null,
): string {
  if (stockType === 'ready')
    return days ? `Ready to ship in ${days} days` : 'Ready to ship';
  return days ? `Made to order, ready in ${days} days` : 'Made to order';
}

export function priceProduct(
  product: StoreProduct,
  rates: ReturnType<typeof completeRates>,
  settings: PricingSettings,
): PricedProduct {
  const variants = product.variants.map((variant): PricedVariant => {
    let breakdown: PriceBreakdown | null = null;
    const input = priceInputFor(
      product.spec,
      variantOptions(variant.options),
      product.category,
    );
    if (rates && !('unpriceable' in input)) {
      try {
        breakdown = calculatePrice(input, rates, settings);
      } catch (error) {
        if (!(error instanceof PricingError)) throw error;
      }
    }
    const enquire =
      settings.ordersPaused ||
      isEnquireOnly(variant.pricePaise, settings, product.spec.enquireOnly);
    // Sold-out pieces keep their Enquire button; the page shows both states.
    const mode: PurchaseMode = !variant.availableForSale
      ? 'sold_out'
      : enquire
        ? 'enquire'
        : 'buy';
    return {
      id: variant.id,
      title: variant.title,
      options: variant.options,
      pricePaise: variant.pricePaise,
      breakdown,
      mode,
    };
  });
  const days = product.spec.deliveryDays ?? null;
  return {
    product,
    variants,
    availability: {
      stockType: product.spec.stockType,
      deliveryDays: days,
      label: availabilityLabel(product.spec.stockType, days),
    },
    ordersPaused: settings.ordersPaused,
  };
}

export async function pricedProduct(
  product: StoreProduct,
): Promise<PricedProduct> {
  const [board, settings] = await Promise.all([getRateBoard(), getSettings()]);
  return priceProduct(product, completeRates(board.effective), settings);
}
