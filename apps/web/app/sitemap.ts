import type { MetadataRoute } from 'next';
import { getCanonicalListings } from '../lib/listings';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://kejalens.ellines.co.ke';

  const routes = [
    '/',
    '/explore',
    '/rent',
    '/buy',
    '/land',
    '/commercial',
    '/short-stay',
    '/developments',
    '/about',
    '/image-credits',
    '/contact',
    '/how-it-works',
    '/post-property',
    '/register',
    '/login',
    '/careers',
    '/privacy',
    '/terms',
    '/cookies',
  ];

  const listingRoutes = getCanonicalListings().map((l) => `/properties/${l.slug}`);

  return [...routes, ...listingRoutes].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: route === '/' ? 1 : 0.8,
  }));
}
