import type { MetadataRoute } from 'next';
import { getCanonicalListings } from '../lib/listings';

export const dynamic = 'force-static';

const BASE_URL = 'https://kejalens.ellines.co.ke';

const STATIC_ROUTES = [
  '/',
  '/explore',
  '/rent',
  '/buy',
  '/land',
  '/commercial',
  '/short-stay',
  '/developments',
  '/about',
  '/contact',
  '/how-it-works',
  '/post-property',
  '/register',
  '/login',
  '/careers',
  '/safety',
  '/terms-and-conditions',
  '/privacy-policy',
  '/cookie-policy',
  '/property-listing-policy',
  '/property-verification-policy',
  '/subscription-and-refund-policy',
];

export default function sitemap(): MetadataRoute.Sitemap {
  const slugs = getCanonicalListings().map((l) => l.slug);
  const listingRoutes = slugs.map((slug) => `/properties/${slug}`);

  return [...STATIC_ROUTES, ...listingRoutes].map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: route === '/' ? 1 : 0.8,
  }));
}
