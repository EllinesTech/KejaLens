import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Cloudflare Pages serves static assets only; produce a static export.
  output: 'export',
  // The default image optimizer requires a Node server, which static
  // exports cannot run. Unoptimized images keep `next/image` working.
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
