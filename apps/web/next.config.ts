import type { NextConfig } from 'next';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const withPWA = require('next-pwa');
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
  // under 'output: export' Next.js emits neither, so Cloudflare Pages serves them.
};

// Task 20.1 - PWA configuration via next-pwa / Workbox.
// NOTE: 'output: export' (static export) means the Workbox webpack plugin does
// not run during the Next.js build; caching is handled by public/sw.js directly.
// We disable next-pwa when output=export is active to prevent the webpack plugin
// from conflicting with static export and causing a build failure.
// This config documents the caching strategy intent and is ready for any
// future SSR/hybrid migration.
const pwaConfig = withPWA({
  dest: 'public',
  register: true,
  skipWaiting: true,
  // Disable in development AND in static-export mode.
  disable: process.env.NODE_ENV === 'development' || nextConfig.output === 'export',
  fallbacks: {
    document: '/offline',
  },
  exclude: [/\/dashboard/, /\/admin/, /\/api/],
  runtimeCaching: [
    {
      urlPattern: /^\/_next\/static\//,
      handler: 'CacheFirst',
      options: {
        cacheName: 'static-assets',
        expiration: { maxEntries: 200, maxAgeSeconds: 365 * 24 * 60 * 60 },
      },
    },
    {
      urlPattern: /^\/($|buy|rent|short-stay|commercial|land|developments)/,
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'category-pages',
        expiration: { maxEntries: 50, maxAgeSeconds: 24 * 60 * 60 },
      },
    },
    {
      urlPattern: /^\/(search|properties)/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'dynamic-pages',
        networkTimeoutSeconds: 10,
        expiration: { maxEntries: 100, maxAgeSeconds: 24 * 60 * 60 },
      },
    },
  ],
});

export default pwaConfig(nextConfig);
