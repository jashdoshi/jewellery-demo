/** SEO: every public page, plus products, collections and Shopify pages when the store is connected. */
import type { MetadataRoute } from 'next';

import { pages } from '@/server/content';
import { isConfigured, siteUrl } from '@/server/env';
import { allProducts, listCollections } from '@/server/shopify/catalog';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = siteUrl();
  const entries: MetadataRoute.Sitemap = [
    { url: `${site}/`, changeFrequency: 'daily', priority: 1 },
  ];
  if (!isConfigured('SHOPIFY_STORE_DOMAIN', 'SHOPIFY_STOREFRONT_TOKEN')) {
    entries.push({
      url: `${site}/products/arc-band`,
      changeFrequency: 'weekly',
      priority: 0.8,
    });
    return entries;
  }
  const [products, collections, contentPages] = await Promise.all([
    allProducts().catch(() => []),
    listCollections().catch(() => []),
    pages().catch(() => []),
  ]);
  for (const product of products)
    entries.push({
      url: `${site}/products/${product.handle}`,
      changeFrequency: 'daily',
      priority: 0.8,
      images: product.image ? [product.image.url] : undefined,
    });
  for (const collection of collections)
    entries.push({
      url: `${site}/collections/${collection.handle}`,
      lastModified: collection.updatedAt,
      changeFrequency: 'daily',
      priority: 0.7,
    });
  for (const contentPage of contentPages)
    entries.push({
      url: `${site}/pages/${contentPage.handle}`,
      lastModified: contentPage.updatedAt,
      priority: 0.4,
    });
  return entries;
}
