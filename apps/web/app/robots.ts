import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/dashboard', '/api', '/account'],
      },
    ],
    sitemap: 'https://www.kejalens.co.ke/sitemap.xml',
  };
}
