/**
 * Domain: the preview checkout's steps and the delivery details it asks for. Pure, so it is tested on its own.
 *
 * The preview stands in for Shopify's checkout until the shop is connected. It takes no payment and sends no order:
 * the details never leave the browser.
 */
import { z } from 'zod';

export const CHECKOUT_STEPS = [
  { id: 'bag', label: 'Bag' },
  { id: 'details', label: 'Details' },
  { id: 'confirmation', label: 'Confirmation' },
] as const;

export type CheckoutStep = (typeof CHECKOUT_STEPS)[number]['id'];

export const CHECKOUT = {
  /** Where the details wait between steps, for this tab only, so a refresh keeps them and closing the tab clears them. */
  storageKey: 'araaha:checkout-details:v1',
  /** Prefix of the preview's order reference; it says plainly that no order exists. */
  referencePrefix: 'PREVIEW',
  referenceLength: 6,
} as const;

/** States and union territories, for the delivery address. */
export const INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;

const required = (label: string): z.ZodString =>
  z.string().trim().min(1, `Enter your ${label}.`);

/** The details form. Messages are written to be shown under the field as they are. */
export const deliveryDetailsSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Enter an email address, like name@example.com.'),
  // Indian mobiles: ten digits starting 6 to 9, with an optional +91 or 0 in front.
  phone: z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s-]/g, '').replace(/^(\+91|0)/, ''))
    .pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number.')),
  name: required('full name'),
  address: required('address'),
  landmark: z.string().trim().max(120).optional().default(''),
  city: required('city'),
  state: z.enum(INDIAN_STATES, { message: 'Choose your state.' }),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, 'Enter a 6-digit pin code.'),
});

export type DeliveryDetails = z.infer<typeof deliveryDetailsSchema>;
export type DeliveryField = keyof DeliveryDetails;

const EMPTY_DETAILS: Readonly<Record<DeliveryField, string>> = {
  email: '',
  phone: '',
  name: '',
  address: '',
  landmark: '',
  city: '',
  state: '',
  pincode: '',
};

export type DetailsResult =
  | { readonly ok: true; readonly details: DeliveryDetails }
  | {
      readonly ok: false;
      readonly errors: Readonly<Partial<Record<DeliveryField, string>>>;
    };

/** Checks the form and returns either the cleaned details or one message per field to fix. */
export function validateDetails(input: unknown): DetailsResult {
  // Untouched fields arrive missing; read them as empty, so each gets its own message instead of a type error.
  const values: Record<string, unknown> = { ...EMPTY_DETAILS };
  if (input && typeof input === 'object') Object.assign(values, input);
  const parsed = deliveryDetailsSchema.safeParse(values);
  if (parsed.success) return { ok: true, details: parsed.data };
  const errors: Partial<Record<DeliveryField, string>> = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0] as DeliveryField | undefined;
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return { ok: false, errors };
}

/**
 * A reference for the preview's confirmation, like PREVIEW-7K3QX9. `random` returns 0 to 1, injected for tests.
 *
 * @example previewReference(Math.random)
 */
export function previewReference(random: () => number): string {
  // No 0/O or 1/I, so the reference reads cleanly aloud.
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const code = Array.from(
    { length: CHECKOUT.referenceLength },
    (): string => alphabet[Math.floor(random() * alphabet.length)] ?? '',
  ).join('');
  return `${CHECKOUT.referencePrefix}-${code}`;
}

/** The step's position, for the progress line: 0, 1 or 2. */
export function stepIndex(step: CheckoutStep): number {
  return CHECKOUT_STEPS.findIndex((item) => item.id === step);
}
