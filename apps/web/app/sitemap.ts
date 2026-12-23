import type { MetadataRoute } from 'next';
import { apiClient } from '../lib/api';

export const dynamic = 'force-dynamic';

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
  '/image-credits',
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

async function fetchAllSlugs(): Promise<string[]> {
  try {
    const res = await apiClient('/listings?status=PUBLISHED&pageSize=500');
    if (!res.ok) return [];
    const data = await res.json() as { items?: { slug: string }[]; data?: { slug: string }[] };
    const items = data.items ?? data.data ?? [];
    return items.map((l) => l.slug).filter(Boolean);
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await fetchAllSlugs();
  const listingRoutes = slugs.map((slug) => `/properties/${slug}`);

  return [...STATIC_ROUTES, ...listingRoutes].map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: route === '/' ? 1 : 0.8,
  }));
}
