import type { NextConfig } from 'next';
import { getEnv } from './lib/env';

// Production build: NEXT_PUBLIC_API_URL should be set, but fall back to the
// deployed NestJS API base (global prefix api/v1) so client fetches target the
// API origin instead of the static site origin, which serves no /reports route.
if (process.env.NODE_ENV === 'production' && !process.env.NEXT_PUBLIC_API_URL) {
  process.env.NEXT_PUBLIC_API_URL = 'https://api.kejalens.ellines.co.ke/api/v1';
}

const apiOrigin = new URL(getEnv().NEXT_PUBLIC_API_URL).origin;

const nextConfig: NextConfig = {
  output: 'export',
  poweredByHeader: false,
  transpilePackages: ['leaflet', 'react-leaflet'],
  images: {
    // unoptimized: required for static export on Cloudflare Pages (Free plan).
    // Cloudflare Image Resizing (/cdn-cgi/image/) requires Pro plan or higher,
    // so the custom loader introduced in 4c143a7 caused every image to 404.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: new URL(apiOrigin).hostname,
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'i.pravatar.cc',
      },
      // Cloudflare R2 public bucket URLs (pub-*.r2.dev pattern)
      {
        protocol: 'https',
        hostname: '**.r2.dev',
      },
      // Custom R2 domain
      {
        protocol: 'https',
        hostname: 'media.kejalens.co.ke',
      },
    ],
  },
  // Security headers and redirects live in public/_headers and public/_redirects:
  // under `output: 'export'` Next.js emits neither, so Cloudflare Pages serves them.
};

export default nextConfig;
