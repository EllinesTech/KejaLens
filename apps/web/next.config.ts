import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Deployed to Cloudflare Workers via @opennextjs/cloudflare (OpenNext),
  // which runs the Next.js server build inside a Worker. Do not use
  // `output: 'export'` — the app needs SSR/server capabilities.
  // The default image optimizer requires a Node server, which the Workers
  // runtime is not. Unoptimized images keep `next/image` working.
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
