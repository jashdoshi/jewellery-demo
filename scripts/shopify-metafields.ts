/**
 * One-off setup: creates the araaha.* product metafield definitions (readable by the storefront and
 * usable as filters) and the order metafields the backend writes. Safe to run again.
 *
 *   SHOPIFY_STORE_DOMAIN=… SHOPIFY_ADMIN_TOKEN=… npm run shopify:metafields
 */
/* eslint-disable no-console */
import {
  METAFIELD_NAMESPACE,
  PRODUCT_METAFIELDS,
} from '../src/features/catalog/spec';

const domain = process.env.SHOPIFY_STORE_DOMAIN;
const token = process.env.SHOPIFY_ADMIN_TOKEN;
const version = process.env.SHOPIFY_API_VERSION ?? '2026-10';
if (!domain || !token) {
  console.error('Set SHOPIFY_STORE_DOMAIN and SHOPIFY_ADMIN_TOKEN first.');
  process.exit(1);
}

const FILTERABLE = new Set([
  'metal',
  'purity',
  'colour',
  'shape',
  'stock_type',
]);
const ORDER_FIELDS = [
  {
    key: 'rate_snapshot',
    name: 'Rate at sale',
    type: 'json',
    description: 'Metal rates and pricing settings when the order was placed',
  },
  {
    key: 'part_payments',
    name: 'Part payments',
    type: 'json',
    description: 'Razorpay payment links for this order',
  },
];

async function create(definition: Record<string, unknown>): Promise<void> {
  const response = await fetch(
    `https://${domain}/admin/api/${version}/graphql.json`,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-Shopify-Access-Token': token!,
      },
      body: JSON.stringify({
        query: `mutation Define($definition: MetafieldDefinitionInput!) {
        metafieldDefinitionCreate(definition: $definition) { createdDefinition { id } userErrors { code message } }
      }`,
        variables: { definition },
      }),
    },
  );
  const body = (await response.json()) as {
    data?: {
      metafieldDefinitionCreate: {
        createdDefinition: { id: string } | null;
        userErrors: { code: string; message: string }[];
      };
    };
    errors?: unknown;
  };
  const result = body.data?.metafieldDefinitionCreate;
  const label = `${definition.ownerType} ${METAFIELD_NAMESPACE}.${definition.key}`;
  if (result?.createdDefinition) console.log(`created  ${label}`);
  else if (result?.userErrors.some((error) => error.code === 'TAKEN'))
    console.log(`exists   ${label}`);
  else
    console.error(
      `failed   ${label}`,
      JSON.stringify(result?.userErrors ?? body.errors),
    );
}

for (const field of PRODUCT_METAFIELDS) {
  await create({
    ownerType: 'PRODUCT',
    namespace: METAFIELD_NAMESPACE,
    key: field.key,
    name: field.name,
    description: field.hint,
    type: field.type,
    pin: true,
    access: { storefront: 'PUBLIC_READ' },
    ...(FILTERABLE.has(field.key)
      ? { capabilities: { smartCollectionCondition: { enabled: true } } }
      : {}),
  });
}
for (const field of ORDER_FIELDS) {
  await create({
    ownerType: 'ORDER',
    namespace: METAFIELD_NAMESPACE,
    ...field,
  });
}
console.log(
  '\nNext: Search & Discovery app → Filters → add Metal, Purity, Metal colour and Shape.',
);
