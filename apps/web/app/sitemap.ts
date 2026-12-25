import type { MetadataRoute } from 'next';
import { getCanonicalListings } from '../lib/listings';

export const dynamic = 'force-static';

const BASE_URL = 'https://www.kejalens.co.ke';

const STATIC_ROUTES = [
  { path: '/', priority: 1.0, changeFrequency: 'daily' as const },
  { path: '/buy', priority: 0.9, changeFrequency: 'daily' as const },
  { path: '/rent', priority: 0.9, changeFrequency: 'daily' as const },
  { path: '/land', priority: 0.9, changeFrequency: 'daily' as const },
  { path: '/commercial', priority: 0.9, changeFrequency: 'daily' as const },
  { path: '/short-stay', priority: 0.9, changeFrequency: 'daily' as const },
  { path: '/developments', priority: 0.9, changeFrequency: 'daily' as const },
  { path: '/search', priority: 0.8, changeFrequency: 'weekly' as const },
  { path: '/explore', priority: 0.8, changeFrequency: 'weekly' as const },
  { path: '/about', priority: 0.5, changeFrequency: 'monthly' as const },
  { path: '/contact', priority: 0.5, changeFrequency: 'monthly' as const },
  { path: '/how-it-works', priority: 0.6, changeFrequency: 'monthly' as const },
  { path: '/post-property', priority: 0.7, changeFrequency: 'monthly' as const },
  { path: '/register', priority: 0.6, changeFrequency: 'monthly' as const },
  { path: '/login', priority: 0.5, changeFrequency: 'monthly' as const },
  { path: '/careers', priority: 0.4, changeFrequency: 'monthly' as const },
  { path: '/safety', priority: 0.5, changeFrequency: 'monthly' as const },
  { path: '/terms-and-conditions', priority: 0.3, changeFrequency: 'yearly' as const },
  { path: '/privacy-policy', priority: 0.3, changeFrequency: 'yearly' as const },
  { path: '/cookie-policy', priority: 0.3, changeFrequency: 'yearly' as const },
  { path: '/property-listing-policy', priority: 0.3, changeFrequency: 'yearly' as const },
  { path: '/property-verification-policy', priority: 0.3, changeFrequency: 'yearly' as const },
  { path: '/subscription-and-refund-policy', priority: 0.3, changeFrequency: 'yearly' as const },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const publishedListings = getCanonicalListings().filter(
    (l) => l.status === 'PUBLISHED',
  );

  const listingEntries: MetadataRoute.Sitemap = publishedListings.map((l) => ({
    url: `${BASE_URL}/properties/${l.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map(({ path, priority, changeFrequency }) => ({
    url: `${BASE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency,
    priority,
  }));

  return [...staticEntries, ...listingEntries];
}
