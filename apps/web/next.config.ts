import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  poweredByHeader: false,
  transpilePackages: ['leaflet', 'react-leaflet'],
  // Static export for Cloudflare Pages: the build writes plain HTML/JS/CSS
  // to `apps/web/out`, which the Pages project uploads as its output dir.
  // The default image optimizer requires a Node server, which static export
  // is not. Unoptimized images keep `next/image` working.

  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
