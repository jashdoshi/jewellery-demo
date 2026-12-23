/** Domain: which size, purity and colour a piece is first shown in, shared by the product page and the homepage bill. */
import type { PricedProduct, PricedVariant } from '@/server/products';

/** Opens on the product's own purity and colour and the middle size, so the first price is the typical one. */
export function defaultVariant(
  data: Pick<PricedProduct, 'product' | 'variants'>,
): PricedVariant {
  const { spec, options } = data.product;
  const sizes =
    options.find((option) => /size/i.test(option.name))?.values ?? [];
  const middleSize = sizes[Math.floor(sizes.length / 2)];
  const score = (variant: PricedVariant): number =>
    (variant.mode === 'sold_out' ? -10 : 0) +
    variant.options.reduce((sum, option) => {
      const value = option.value.toLowerCase();
      if (spec.purity && value === spec.purity.toLowerCase()) return sum + 1;
      if (spec.colour && value === spec.colour) return sum + 1;
      if (/size/i.test(option.name) && option.value === middleSize)
        return sum + 1;
      return sum;
    }, 0);
  return [...data.variants].sort((a, b) => score(b) - score(a))[0];
}
