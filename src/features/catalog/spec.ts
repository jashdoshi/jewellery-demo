/** Domain layer: the jewellery facts stored as `araaha.*` metafields on each Shopify product, parsed and checked. */
import { z } from 'zod';

import { METALS } from '../pricing/types';
import type { PriceInput } from '../pricing/engine';
import type { MakingCharge, Metal, Stone } from '../pricing/types';

export const METAFIELD_NAMESPACE = 'araaha';

/** Every product metafield key, its Shopify type and what the owner types into it. */
export const PRODUCT_METAFIELDS = [
  {
    key: 'metal',
    type: 'single_line_text_field',
    name: 'Metal',
    hint: 'gold, silver or platinum',
  },
  {
    key: 'purity',
    type: 'single_line_text_field',
    name: 'Purity',
    hint: '14KT, 18KT, 22KT, 925, 950',
  },
  {
    key: 'weight_mg',
    type: 'number_integer',
    name: 'Weight (mg)',
    hint: 'Net metal weight of the default size, in milligrams',
  },
  {
    key: 'stones',
    type: 'json',
    name: 'Stones',
    hint: '[{"type":"lab-diamond","quality":"VS1-F","shape":"oval","carat":1.02,"count":1}]',
  },
  {
    key: 'huid',
    type: 'single_line_text_field',
    name: 'HUID',
    hint: 'Six-character BIS hallmark id',
  },
  {
    key: 'certificate',
    type: 'single_line_text_field',
    name: 'Certificate',
    hint: 'IGI / GIA number or link',
  },
  {
    key: 'making_charge',
    type: 'json',
    name: 'Making charge',
    hint: '{"type":"percent","value":1200,"minPaise":180000}',
  },
  {
    key: 'size_weights',
    type: 'json',
    name: 'Size to weight',
    hint: '{"12":3200,"14":3400} or {"18KT":{"12":3200}}',
  },
  {
    key: 'delivery_days',
    type: 'number_integer',
    name: 'Delivery days',
    hint: 'Working days to dispatch',
  },
  {
    key: 'stock_type',
    type: 'single_line_text_field',
    name: 'Stock type',
    hint: 'ready or made_to_order',
  },
  {
    key: 'shape',
    type: 'single_line_text_field',
    name: 'Shape',
    hint: 'Main stone shape, for Discover by shape',
  },
  {
    key: 'colour',
    type: 'single_line_text_field',
    name: 'Metal colour',
    hint: 'yellow, rose or white',
  },
  {
    key: 'enquire_only',
    type: 'boolean',
    name: 'Enquire only',
    hint: 'Always show Enquire instead of Buy',
  },
  {
    key: 'fixed_price',
    type: 'boolean',
    name: 'Fixed price',
    hint: 'Skip live repricing for this product',
  },
] as const;

export type ProductMetafieldKey = (typeof PRODUCT_METAFIELDS)[number]['key'];

const makingSchema = z.object({
  type: z.enum(['percent', 'per_gram', 'flat']),
  value: z.number().nonnegative(),
  minPaise: z.number().int().nonnegative().optional(),
});
const stoneSchema = z.object({
  type: z.string().min(1),
  quality: z.string().optional(),
  shape: z.string().optional(),
  carat: z.number().positive().optional(),
  count: z.number().int().positive().optional(),
  certificate: z.string().optional(),
  pricePaise: z.number().int().nonnegative().optional(),
});
const weightTable = z.record(z.string(), z.number().int().positive());
// Sizes map to milligrams; a purity key may hold its own size table that wins over the flat one.
const sizeWeightsSchema = z.record(
  z.string(),
  z.union([z.number().int().positive(), weightTable]),
);

export interface ProductSpec {
  readonly metal?: Metal;
  readonly purity?: string;
  readonly weightMilligrams?: number;
  readonly stones: readonly Stone[];
  readonly huid?: string;
  readonly certificate?: string;
  readonly making?: MakingCharge;
  readonly sizeWeights?: z.infer<typeof sizeWeightsSchema>;
  readonly deliveryDays?: number;
  readonly stockType: 'ready' | 'made_to_order';
  readonly shape?: string;
  readonly colour?: string;
  readonly enquireOnly: boolean;
  readonly fixedPrice: boolean;
  /** Metafields that were present but unreadable, so the owner can fix them. */
  readonly problems: readonly string[];
}

function parseJson<T>(
  raw: string | undefined,
  schema: z.ZodType<T>,
  key: string,
  problems: string[],
): T | undefined {
  if (!raw) return undefined;
  try {
    const result = schema.safeParse(JSON.parse(raw));
    if (result.success) return result.data;
  } catch {
    // Falls through to the problem below.
  }
  problems.push(key);
  return undefined;
}

/** Builds a spec from raw `key → value` metafield strings as both Shopify APIs return them. */
export function parseProductSpec(
  fields: Readonly<Record<string, string | undefined>>,
): ProductSpec {
  const problems: string[] = [];
  const metal = fields.metal?.trim().toLowerCase();
  if (metal && !METALS.includes(metal as Metal)) problems.push('metal');
  const weight = fields.weight_mg
    ? Number.parseInt(fields.weight_mg, 10)
    : undefined;
  if (weight !== undefined && !(weight > 0)) problems.push('weight_mg');
  const days = fields.delivery_days
    ? Number.parseInt(fields.delivery_days, 10)
    : undefined;
  return {
    metal: METALS.includes(metal as Metal) ? (metal as Metal) : undefined,
    purity: fields.purity?.trim() || undefined,
    weightMilligrams: weight && weight > 0 ? weight : undefined,
    stones:
      parseJson(fields.stones, z.array(stoneSchema), 'stones', problems) ?? [],
    huid: fields.huid?.trim() || undefined,
    certificate: fields.certificate?.trim() || undefined,
    making: parseJson(
      fields.making_charge,
      makingSchema,
      'making_charge',
      problems,
    ),
    sizeWeights: parseJson(
      fields.size_weights,
      sizeWeightsSchema,
      'size_weights',
      problems,
    ),
    deliveryDays: days && days > 0 ? days : undefined,
    stockType:
      fields.stock_type?.trim() === 'made_to_order' ? 'made_to_order' : 'ready',
    shape: fields.shape?.trim().toLowerCase() || undefined,
    colour: fields.colour?.trim().toLowerCase() || undefined,
    enquireOnly: fields.enquire_only === 'true',
    fixedPrice: fields.fixed_price === 'true',
    problems,
  };
}

export interface VariantOptions {
  readonly size?: string;
  readonly purity?: string;
}

/** Reads the size and purity a variant picks from its option names, whatever the owner called them. */
export function variantOptions(
  selected: readonly { name: string; value: string }[],
): VariantOptions {
  const find = (pattern: RegExp): string | undefined =>
    selected.find((option): boolean => pattern.test(option.name))?.value;
  return { size: find(/size/i), purity: find(/purity|carat|karat|kt/i) };
}

/** Turns a spec plus a variant's options into the engine's input, or explains why it cannot be priced. */
export function priceInputFor(
  spec: ProductSpec,
  options: VariantOptions,
  category?: string,
): PriceInput | { readonly unpriceable: string } {
  if (spec.fixedPrice) return { unpriceable: 'fixed price' };
  if (!spec.metal) return { unpriceable: 'no metal' };
  const purity = options.purity ?? spec.purity;
  if (!purity) return { unpriceable: 'no purity' };
  let weight = spec.weightMilligrams;
  const table = spec.sizeWeights;
  if (table && options.size) {
    const nested = table[purity];
    const byPurity = typeof nested === 'object' ? nested : undefined;
    const flat = table[options.size];
    weight =
      byPurity?.[options.size] ??
      (typeof flat === 'number' ? flat : undefined) ??
      weight;
  }
  if (!weight) return { unpriceable: 'no weight' };
  return {
    metal: spec.metal,
    purity,
    weightMilligrams: weight,
    stones: spec.stones,
    making: spec.making,
    category,
  };
}
