/** Route: Google Merchant Center product feed (RSS 2.0). Add this URL as a scheduled fetch in Merchant Center. */
import { escapeHtml } from '@/server/notify/email';
import { siteUrl } from '@/server/env';
import { route } from '@/server/http';
import { allProducts } from '@/server/shopify/catalog';

export const revalidate = 3600;

export const GET = route(async () => {
  const site = siteUrl();
  const items = (await allProducts())
    .flatMap((product) =>
      product.variants.map((variant) => {
        const image = variant.image ?? product.image;
        return `<item>
  <g:id>${escapeHtml(variant.sku || variant.id.split('/').pop())}</g:id>
  <g:item_group_id>${escapeHtml(product.id.split('/').pop())}</g:item_group_id>
  <g:title>${escapeHtml(`${product.title}${variant.title !== 'Default Title' ? ` · ${variant.title}` : ''}`)}</g:title>
  <g:description>${escapeHtml(product.description.slice(0, 4_900))}</g:description>
  <g:link>${site}/products/${product.handle}</g:link>
  ${image ? `<g:image_link>${escapeHtml(image.url)}</g:image_link>` : ''}
  <g:availability>${variant.availableForSale ? (product.spec.stockType === 'made_to_order' ? 'preorder' : 'in_stock') : 'out_of_stock'}</g:availability>
  <g:price>${(variant.pricePaise / 100).toFixed(2)} INR</g:price>
  <g:brand>Araaha Jewels</g:brand>
  <g:condition>new</g:condition>
  <g:google_product_category>188</g:google_product_category>
  <g:product_type>${escapeHtml(product.category)}</g:product_type>
  ${product.spec.metal ? `<g:material>${escapeHtml(product.spec.metal)}</g:material>` : ''}
  ${product.spec.colour ? `<g:color>${escapeHtml(product.spec.colour)}</g:color>` : ''}
  <g:identifier_exists>no</g:identifier_exists>
</item>`;
      }),
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>Araaha Jewels</title>
<link>${site}</link>
<description>Araaha Jewels products</description>
${items}
</channel>
</rss>`;
  return new Response(xml, {
    headers: { 'content-type': 'application/xml; charset=utf-8' },
  });
});
