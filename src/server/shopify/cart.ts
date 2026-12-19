/** Data layer: the Shopify cart through the Storefront API. Cart attributes carry PAN, consent and the verified phone into the order. */
import 'server-only';

import { decimalToPaise } from '@/features/pricing';

import { assertNoUserErrors, storefront } from './client';

const CART_FIELDS = /* GraphQL */ `
  fragment StoreCart on Cart {
    id
    checkoutUrl
    totalQuantity
    note
    attributes {
      key
      value
    }
    buyerIdentity {
      email
      phone
      countryCode
    }
    cost {
      subtotalAmount {
        amount
      }
      totalAmount {
        amount
      }
    }
    lines(first: 100) {
      nodes {
        id
        quantity
        attributes {
          key
          value
        }
        cost {
          totalAmount {
            amount
          }
          amountPerQuantity {
            amount
          }
        }
        merchandise {
          ... on ProductVariant {
            id
            title
            availableForSale
            selectedOptions {
              name
              value
            }
            image {
              url
              altText
            }
            product {
              handle
              title
              productType
            }
          }
        }
      }
    }
  }
`;

interface RawCart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  note: string | null;
  attributes: { key: string; value: string }[];
  buyerIdentity: {
    email: string | null;
    phone: string | null;
    countryCode: string | null;
  };
  cost: { subtotalAmount: { amount: string }; totalAmount: { amount: string } };
  lines: {
    nodes: {
      id: string;
      quantity: number;
      attributes: { key: string; value: string }[];
      cost: {
        totalAmount: { amount: string };
        amountPerQuantity: { amount: string };
      };
      merchandise: {
        id: string;
        title: string;
        availableForSale: boolean;
        selectedOptions: { name: string; value: string }[];
        image: { url: string; altText: string | null } | null;
        product: { handle: string; title: string; productType: string };
      };
    }[];
  };
}

export interface CartLine {
  readonly id: string;
  readonly quantity: number;
  readonly variantId: string;
  readonly variantTitle: string;
  readonly productHandle: string;
  readonly productTitle: string;
  readonly category: string;
  readonly options: readonly { name: string; value: string }[];
  readonly image: { url: string; altText: string | null } | null;
  readonly unitPaise: number;
  readonly totalPaise: number;
  readonly availableForSale: boolean;
  readonly attributes: Readonly<Record<string, string>>;
}

export interface Cart {
  readonly id: string;
  readonly checkoutUrl: string;
  readonly count: number;
  readonly subtotalPaise: number;
  readonly totalPaise: number;
  readonly attributes: Readonly<Record<string, string>>;
  readonly email: string | null;
  readonly phone: string | null;
  readonly lines: readonly CartLine[];
}

const toRecord = (
  pairs: { key: string; value: string }[],
): Record<string, string> =>
  Object.fromEntries(pairs.map((pair) => [pair.key, pair.value]));

function mapCart(raw: RawCart): Cart {
  return {
    id: raw.id,
    checkoutUrl: raw.checkoutUrl,
    count: raw.totalQuantity,
    subtotalPaise: decimalToPaise(raw.cost.subtotalAmount.amount),
    totalPaise: decimalToPaise(raw.cost.totalAmount.amount),
    attributes: toRecord(raw.attributes),
    email: raw.buyerIdentity.email,
    phone: raw.buyerIdentity.phone,
    lines: raw.lines.nodes.map((line) => ({
      id: line.id,
      quantity: line.quantity,
      variantId: line.merchandise.id,
      variantTitle: line.merchandise.title,
      productHandle: line.merchandise.product.handle,
      productTitle: line.merchandise.product.title,
      category: line.merchandise.product.productType,
      options: line.merchandise.selectedOptions,
      image: line.merchandise.image,
      unitPaise: decimalToPaise(line.cost.amountPerQuantity.amount),
      totalPaise: decimalToPaise(line.cost.totalAmount.amount),
      availableForSale: line.merchandise.availableForSale,
      attributes: toRecord(line.attributes),
    })),
  };
}

/** The token Shopify puts on the order as `cart_token`, used to mark a reminded cart as bought. */
export function cartToken(cartId: string): string {
  return cartId.split('/').pop()?.split('?')[0] ?? cartId;
}

type Mutation<K extends string> = Record<
  K,
  {
    cart: RawCart | null;
    userErrors: { field: string[] | null; message: string }[];
  }
>;

async function mutate<K extends string>(
  name: K,
  mutation: string,
  variables: Record<string, unknown>,
): Promise<Cart> {
  const data = await storefront<Mutation<K>>(
    `${CART_FIELDS} ${mutation}`,
    variables,
    { noStore: true },
  );
  assertNoUserErrors(data[name].userErrors, name);
  if (!data[name].cart) throw new Error(`${name} returned no cart`);
  return mapCart(data[name].cart!);
}

export interface LineInput {
  readonly variantId: string;
  readonly quantity: number;
  readonly attributes?: Readonly<Record<string, string>>;
}

const lineInput = (line: LineInput): Record<string, unknown> => ({
  merchandiseId: line.variantId,
  quantity: line.quantity,
  attributes: Object.entries(line.attributes ?? {}).map(([key, value]) => ({
    key,
    value,
  })),
});

export async function getCart(cartId: string): Promise<Cart | null> {
  const data = await storefront<{ cart: RawCart | null }>(
    `${CART_FIELDS} query Cart($id: ID!) { cart(id: $id) { ...StoreCart } }`,
    { id: cartId },
    { noStore: true },
  );
  return data.cart ? mapCart(data.cart) : null;
}

export function createCart(lines: readonly LineInput[]): Promise<Cart> {
  return mutate(
    'cartCreate',
    `mutation Create($input: CartInput!) { cartCreate(input: $input) { cart { ...StoreCart } userErrors { field message } } }`,
    {
      input: {
        lines: lines.map(lineInput),
        buyerIdentity: { countryCode: 'IN' },
      },
    },
  );
}

export function addLines(
  cartId: string,
  lines: readonly LineInput[],
): Promise<Cart> {
  return mutate(
    'cartLinesAdd',
    `mutation Add($cartId: ID!, $lines: [CartLineInput!]!) { cartLinesAdd(cartId: $cartId, lines: $lines) { cart { ...StoreCart } userErrors { field message } } }`,
    { cartId, lines: lines.map(lineInput) },
  );
}

export function updateLines(
  cartId: string,
  lines: readonly { id: string; quantity: number }[],
): Promise<Cart> {
  return mutate(
    'cartLinesUpdate',
    `mutation Update($cartId: ID!, $lines: [CartLineUpdateInput!]!) { cartLinesUpdate(cartId: $cartId, lines: $lines) { cart { ...StoreCart } userErrors { field message } } }`,
    { cartId, lines },
  );
}

export function removeLines(
  cartId: string,
  lineIds: readonly string[],
): Promise<Cart> {
  return mutate(
    'cartLinesRemove',
    `mutation Remove($cartId: ID!, $lineIds: [ID!]!) { cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { cart { ...StoreCart } userErrors { field message } } }`,
    { cartId, lineIds },
  );
}

/** Merges new attributes over the existing ones; Shopify replaces the whole list on every update. */
export async function setAttributes(
  cart: Cart,
  attributes: Readonly<Record<string, string>>,
): Promise<Cart> {
  const merged = { ...cart.attributes, ...attributes };
  return mutate(
    'cartAttributesUpdate',
    `mutation Attributes($cartId: ID!, $attributes: [AttributeInput!]!) { cartAttributesUpdate(cartId: $cartId, attributes: $attributes) { cart { ...StoreCart } userErrors { field message } } }`,
    {
      cartId: cart.id,
      attributes: Object.entries(merged).map(([key, value]) => ({
        key,
        value,
      })),
    },
  );
}

export function setBuyerIdentity(
  cartId: string,
  identity: { email?: string; phone?: string; customerAccessToken?: string },
): Promise<Cart> {
  return mutate(
    'cartBuyerIdentityUpdate',
    `mutation Buyer($cartId: ID!, $buyerIdentity: CartBuyerIdentityInput!) { cartBuyerIdentityUpdate(cartId: $cartId, buyerIdentity: $buyerIdentity) { cart { ...StoreCart } userErrors { field message } } }`,
    { cartId, buyerIdentity: { countryCode: 'IN', ...identity } },
  );
}

export function applyDiscountCodes(
  cartId: string,
  codes: readonly string[],
): Promise<Cart> {
  return mutate(
    'cartDiscountCodesUpdate',
    `mutation Discounts($cartId: ID!, $codes: [String!]) { cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $codes) { cart { ...StoreCart } userErrors { field message } } }`,
    { cartId, codes },
  );
}

export function applyGiftCards(
  cartId: string,
  codes: readonly string[],
): Promise<Cart> {
  return mutate(
    'cartGiftCardCodesUpdate',
    `mutation GiftCards($cartId: ID!, $codes: [String!]!) { cartGiftCardCodesUpdate(cartId: $cartId, giftCardCodes: $codes) { cart { ...StoreCart } userErrors { field message } } }`,
    { cartId, codes },
  );
}

/** Attribute names that travel to the order as note attributes. */
export const CART_ATTRIBUTES = {
  pan: 'PAN',
  panName: 'PAN name',
  verifiedPhone: 'Verified phone',
  marketingConsent: 'Marketing consent',
  giftMessage: 'Gift message',
} as const;
