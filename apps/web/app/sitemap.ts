import type { MetadataRoute } from 'next';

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

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: route === '/' ? 1 : 0.8,
  }));
}
