/** Product route: any piece by its Shopify handle, with its live price and Google product data. */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

import { SiteShell } from '@/features/shell/SiteShell';
import { ProductView } from '@/features/shop/ProductView';
import { siteUrl } from '@/server/env';
import { findProduct } from '@/server/storefront';

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await findProduct((await params).handle);
  if (!data) return { title: 'Not found · Araaha Jewels' };
  const { product } = data;
  const image = product.image
    ? [{ url: product.image.url, alt: product.image.altText ?? product.title }]
    : undefined;
  return {
    title: `${product.seo.title ?? product.title} · Araaha Jewels`,
    description: product.seo.description ?? product.description,
    alternates: { canonical: `/products/${product.handle}` },
    openGraph: {
      title: product.title,
      description: product.description,
      images: image,
      type: 'website',
    },
  };
}

export default async function ProductPage({
  params,
}: Props): Promise<ReactElement> {
  const data = await findProduct((await params).handle);
  if (!data) notFound();
  const { product, variants } = data;
  const offerPrices = variants.map((variant) => variant.pricePaise / 100);
  // Google reads this for rich results and Merchant Center listings.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description,
    image: product.images.map((image) =>
      image.url.startsWith('http') ? image.url : `${siteUrl()}${image.url}`,
    ),
    brand: { '@type': 'Brand', name: 'Araaha Jewels' },
    category: product.category,
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'INR',
      lowPrice: Math.min(...offerPrices).toFixed(2),
      highPrice: Math.max(...offerPrices).toFixed(2),
      offerCount: variants.length,
      availability: product.soldOut
        ? 'https://schema.org/OutOfStock'
        : 'https://schema.org/InStock',
      url: `${siteUrl()}/products/${product.handle}`,
    },
  };
  return (
    <SiteShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <ProductView
        data={data}
        whatsapp={
          process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, '') || null
        }
      />
    </SiteShell>
  );
}
