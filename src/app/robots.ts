/** SEO: lets search engines in, keeps them out of the owner panel and the API. */
import type { MetadataRoute } from 'next';

import { siteUrl } from '@/server/env';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
