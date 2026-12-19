/**
 * Data layer: text the owner edits herself in Shopify.
 * - Homepage copy: a metaobject of type `homepage` with handle `main` (fields are free-form key → text).
 * - FAQ: metaobjects of type `faq` with `question`, `answer` and an optional `group`.
 * - Policies: Settings → Policies in Shopify admin.
 * - Other pages behind the footer links: Online Store → Pages.
 */
import 'server-only';

import { storefront } from './shopify/client';

const TAGS = { tags: ['shopify', 'content'], revalidate: 600 };

export async function homepageContent(): Promise<Record<string, string>> {
  const data = await storefront<{
    metaobject: { fields: { key: string; value: string | null }[] } | null;
  }>(
    `query { metaobject(handle: { type: "homepage", handle: "main" }) { fields { key value } } }`,
    {},
    TAGS,
  );
  return Object.fromEntries(
    (data.metaobject?.fields ?? []).map((field) => [
      field.key,
      field.value ?? '',
    ]),
  );
}

export interface Faq {
  readonly question: string;
  readonly answer: string;
  readonly group: string;
}

export async function faqs(): Promise<Faq[]> {
  const data = await storefront<{
    metaobjects: {
      nodes: { fields: { key: string; value: string | null }[] }[];
    };
  }>(
    `query { metaobjects(type: "faq", first: 100) { nodes { fields { key value } } } }`,
    {},
    TAGS,
  );
  return data.metaobjects.nodes.map((node) => {
    const fields = Object.fromEntries(
      node.fields.map((field) => [field.key, field.value ?? '']),
    );
    return {
      question: fields.question ?? '',
      answer: fields.answer ?? '',
      group: fields.group ?? 'General',
    };
  });
}

export interface ContentPage {
  readonly handle: string;
  readonly title: string;
  readonly body: string;
  readonly summary: string;
  readonly updatedAt: string;
}

export async function page(handle: string): Promise<ContentPage | null> {
  const data = await storefront<{
    page: {
      handle: string;
      title: string;
      body: string;
      bodySummary: string;
      updatedAt: string;
    } | null;
  }>(
    `query Page($handle: String!) { page(handle: $handle) { handle title body bodySummary updatedAt } }`,
    { handle },
    TAGS,
  );
  return data.page ? { ...data.page, summary: data.page.bodySummary } : null;
}

export async function pages(): Promise<
  Pick<ContentPage, 'handle' | 'title' | 'updatedAt'>[]
> {
  const data = await storefront<{
    pages: { nodes: { handle: string; title: string; updatedAt: string }[] };
  }>(
    `query { pages(first: 100) { nodes { handle title updatedAt } } }`,
    {},
    TAGS,
  );
  return data.pages.nodes;
}

export const POLICY_HANDLES = {
  'privacy-policy': 'privacyPolicy',
  'refund-policy': 'refundPolicy',
  'shipping-policy': 'shippingPolicy',
  'terms-of-service': 'termsOfService',
} as const;

export async function policy(
  handle: keyof typeof POLICY_HANDLES,
): Promise<{ title: string; body: string } | null> {
  const field = POLICY_HANDLES[handle];
  const data = await storefront<{
    shop: Record<string, { title: string; body: string } | null>;
  }>(`query { shop { ${field} { title body } } }`, {}, TAGS);
  return data.shop[field];
}
