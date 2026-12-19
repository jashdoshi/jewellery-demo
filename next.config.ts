/** Build configuration: a server-rendered storefront so API routes, webhooks and scheduled jobs can run. */
import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  images: { unoptimized: true },
  devIndicators: false,
};
export default nextConfig;
