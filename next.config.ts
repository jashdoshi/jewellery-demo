/** Build configuration: exports this browser-only experience for static hosting. */
import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  devIndicators: false,
};
export default nextConfig;
