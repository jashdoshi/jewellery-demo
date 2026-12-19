/** Data layer: the order reads and writes the backend needs from the Admin API. */
import 'server-only';

import { decimalToPaise } from '@/features/pricing';

import { admin, assertNoUserErrors, orderGid } from './client';

export interface OrderLine {
  readonly title: string;
  readonly variantTitle: string | null;
  readonly sku: string | null;
  readonly quantity: number;
  readonly unitPaise: number;
  readonly totalPaise: number;
  readonly hsn: string;
  readonly weightGrams: number;
}

export interface Address {
  readonly name: string;
  readonly phone: string | null;
  readonly address1: string;
  readonly address2: string | null;
  readonly city: string;
  readonly province: string;
  readonly provinceCode: string | null;
  readonly zip: string;
  readonly country: string;
}

export interface Order {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
  readonly email: string | null;
  readonly phone: string | null;
  readonly customerId: string | null;
  readonly customerName: string;
  readonly subtotalPaise: number;
  readonly shippingPaise: number;
  readonly totalPaise: number;
  readonly outstandingPaise: number;
  readonly taxesIncluded: boolean;
  readonly financialStatus: string | null;
  readonly tags: readonly string[];
  readonly attributes: Readonly<Record<string, string>>;
  readonly shippingAddress: Address | null;
  readonly billingAddress: Address | null;
  readonly lines: readonly OrderLine[];
}

const ADDRESS =
  'name phone address1 address2 city province provinceCode zip country';

export async function getOrder(id: string | number): Promise<Order> {
  const data = await admin<{
    order: {
      id: string;
      name: string;
      createdAt: string;
      email: string | null;
      phone: string | null;
      customer: { id: string; displayName: string } | null;
      taxesIncluded: boolean;
      displayFinancialStatus: string | null;
      tags: string[];
      customAttributes: { key: string; value: string | null }[];
      subtotalPriceSet: { shopMoney: { amount: string } };
      totalShippingPriceSet: { shopMoney: { amount: string } };
      totalPriceSet: { shopMoney: { amount: string } };
      totalOutstandingSet: { shopMoney: { amount: string } };
      shippingAddress: Address | null;
      billingAddress: Address | null;
      lineItems: {
        nodes: {
          title: string;
          variantTitle: string | null;
          sku: string | null;
          quantity: number;
          originalUnitPriceSet: { shopMoney: { amount: string } };
          discountedTotalSet: { shopMoney: { amount: string } };
          variant: {
            inventoryItem: {
              harmonizedSystemCode: string | null;
              measurement: { weight: { value: number; unit: string } | null };
            };
          } | null;
        }[];
      };
    } | null;
  }>(
    `query Order($id: ID!) {
      order(id: $id) {
        id name createdAt email phone taxesIncluded displayFinancialStatus tags
        customer { id displayName }
        customAttributes { key value }
        subtotalPriceSet { shopMoney { amount } }
        totalShippingPriceSet { shopMoney { amount } }
        totalPriceSet { shopMoney { amount } }
        totalOutstandingSet { shopMoney { amount } }
        shippingAddress { ${ADDRESS} }
        billingAddress { ${ADDRESS} }
        lineItems(first: 100) {
          nodes {
            title variantTitle sku quantity
            originalUnitPriceSet { shopMoney { amount } }
            discountedTotalSet { shopMoney { amount } }
            variant { inventoryItem { harmonizedSystemCode measurement { weight { value unit } } } }
          }
        }
      }
    }`,
    { id: orderGid(id) },
  );
  const order = data.order;
  if (!order) throw new Error(`Order ${id} not found`);
  return {
    id: order.id,
    name: order.name,
    createdAt: order.createdAt,
    email: order.email,
    phone:
      order.phone ??
      order.shippingAddress?.phone ??
      order.billingAddress?.phone ??
      null,
    customerId: order.customer?.id ?? null,
    customerName:
      order.customer?.displayName ?? order.shippingAddress?.name ?? '',
    subtotalPaise: decimalToPaise(order.subtotalPriceSet.shopMoney.amount),
    shippingPaise: decimalToPaise(order.totalShippingPriceSet.shopMoney.amount),
    totalPaise: decimalToPaise(order.totalPriceSet.shopMoney.amount),
    outstandingPaise: decimalToPaise(
      order.totalOutstandingSet.shopMoney.amount,
    ),
    taxesIncluded: order.taxesIncluded,
    financialStatus: order.displayFinancialStatus,
    tags: order.tags,
    attributes: Object.fromEntries(
      order.customAttributes.map((pair) => [pair.key, pair.value ?? '']),
    ),
    shippingAddress: order.shippingAddress,
    billingAddress: order.billingAddress,
    lines: order.lineItems.nodes.map((line) => {
      const weight = line.variant?.inventoryItem.measurement.weight;
      const grams = !weight
        ? 0
        : weight.unit === 'KILOGRAMS'
          ? weight.value * 1_000
          : weight.unit === 'GRAMS'
            ? weight.value
            : weight.value * 28.3495;
      return {
        title: line.title,
        variantTitle: line.variantTitle,
        sku: line.sku,
        quantity: line.quantity,
        unitPaise: decimalToPaise(line.originalUnitPriceSet.shopMoney.amount),
        totalPaise: decimalToPaise(line.discountedTotalSet.shopMoney.amount),
        // 7113: articles of jewellery of precious metal.
        hsn: line.variant?.inventoryItem.harmonizedSystemCode || '7113',
        weightGrams: grams,
      };
    }),
  };
}

export async function setOrderMetafield(
  orderId: string,
  key: string,
  value: unknown,
): Promise<void> {
  const data = await admin<{
    metafieldsSet: { userErrors: { field: string[]; message: string }[] };
  }>(
    `mutation Set($metafields: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $metafields) { userErrors { field message } } }`,
    {
      metafields: [
        {
          ownerId: orderGid(orderId),
          namespace: 'araaha',
          key,
          type: 'json',
          value: JSON.stringify(value),
        },
      ],
    },
  );
  assertNoUserErrors(data.metafieldsSet.userErrors, `Set order ${key}`);
}

export async function addOrderTags(
  orderId: string,
  tags: readonly string[],
): Promise<void> {
  const data = await admin<{
    tagsAdd: { userErrors: { field: string[]; message: string }[] };
  }>(
    `mutation Tag($id: ID!, $tags: [String!]!) { tagsAdd(id: $id, tags: $tags) { userErrors { field message } } }`,
    { id: orderGid(orderId), tags },
  );
  assertNoUserErrors(data.tagsAdd.userErrors, 'Tag order');
}

export async function markOrderPaid(orderId: string): Promise<void> {
  const data = await admin<{
    orderMarkAsPaid: { userErrors: { field: string[]; message: string }[] };
  }>(
    `mutation Paid($input: OrderMarkAsPaidInput!) { orderMarkAsPaid(input: $input) { userErrors { field message } } }`,
    { input: { id: orderGid(orderId) } },
  );
  assertNoUserErrors(data.orderMarkAsPaid.userErrors, 'Mark order paid');
}

/** Marks every open fulfilment order as shipped with tracking, which triggers the shipped message. */
export async function fulfilWithTracking(
  orderId: string,
  tracking: { company: string; number: string; url: string },
): Promise<void> {
  const data = await admin<{
    order: { fulfillmentOrders: { nodes: { id: string; status: string }[] } };
  }>(
    `query Fulfilment($id: ID!) { order(id: $id) { fulfillmentOrders(first: 10) { nodes { id status } } } }`,
    { id: orderGid(orderId) },
  );
  const open = data.order.fulfillmentOrders.nodes.filter(
    (node) => node.status === 'OPEN' || node.status === 'IN_PROGRESS',
  );
  if (!open.length) return;
  const result = await admin<{
    fulfillmentCreate: { userErrors: { field: string[]; message: string }[] };
  }>(
    `mutation Fulfil($fulfillment: FulfillmentInput!) { fulfillmentCreate(fulfillment: $fulfillment) { userErrors { field message } } }`,
    {
      fulfillment: {
        lineItemsByFulfillmentOrder: open.map((node) => ({
          fulfillmentOrderId: node.id,
        })),
        trackingInfo: tracking,
        notifyCustomer: false,
      },
    },
  );
  assertNoUserErrors(result.fulfillmentCreate.userErrors, 'Fulfil order');
}

/** Records email marketing consent given by the tick box in the cart. */
export async function subscribeCustomerEmail(
  customerId: string,
): Promise<void> {
  const data = await admin<{
    customerEmailMarketingConsentUpdate: {
      userErrors: { field: string[]; message: string }[];
    };
  }>(
    `mutation Consent($input: CustomerEmailMarketingConsentUpdateInput!) {
      customerEmailMarketingConsentUpdate(input: $input) { userErrors { field message } }
    }`,
    {
      input: {
        customerId,
        emailMarketingConsent: {
          marketingState: 'SUBSCRIBED',
          marketingOptInLevel: 'SINGLE_OPT_IN',
          consentUpdatedAt: new Date().toISOString(),
        },
      },
    },
  );
  assertNoUserErrors(
    data.customerEmailMarketingConsentUpdate.userErrors,
    'Update consent',
  );
}
