import type { NextConfig } from 'next';
import { getEnv } from './lib/env';

// Production build: NEXT_PUBLIC_API_URL should be set, but fall back gracefully
// for static-export builds on Cloudflare Pages where no backend API is needed yet.
if (process.env.NODE_ENV === 'production' && !process.env.NEXT_PUBLIC_API_URL) {
  process.env.NEXT_PUBLIC_API_URL = 'https://kejalens.ellines.co.ke';
}

const apiOrigin = new URL(getEnv().NEXT_PUBLIC_API_URL).origin;

const nextConfig: NextConfig = {
  output: 'export',
  poweredByHeader: false,
  transpilePackages: ['leaflet', 'react-leaflet'],
  images: {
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
    ],
  },
  async headers() {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      `img-src 'self' data: https://images.unsplash.com https://i.pravatar.cc ${apiOrigin}`,
      `connect-src 'self' ${apiOrigin}`,
      "font-src 'self'",
      "frame-ancestors 'none'",
    ].join('; ');

    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: '/terms', destination: '/terms-and-conditions', permanent: true },
      { source: '/privacy', destination: '/privacy-policy', permanent: true },
      { source: '/cookies', destination: '/cookie-policy', permanent: true },
    ];
  },
};

export default nextConfig;
