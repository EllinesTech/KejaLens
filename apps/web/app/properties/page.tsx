'use client';

import React, { useEffect } from 'react';

// Static-export-friendly redirect for legacy /properties URLs.
// /properties?category=RENTAL → /rent
// /properties?category=SALE   → /buy
// /properties?category=...    → category route or /explore
// /properties?q=...           → /explore?q=...
// /properties?location=...    → /explore?location=...
const categoryRouteMap: Record<string, string> = {
  RENTAL: '/rent',
  SALE: '/buy',
  LAND: '/land',
  COMMERCIAL: '/commercial',
  SHORT_STAY: '/short-stay',
  DEVELOPMENT: '/developments',
};

export default function PropertiesRedirectPage() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const category = params.get('category') ?? '';
    if (categoryRouteMap[category]) {
      window.location.replace(categoryRouteMap[category]);
      return;
    }
    const query: string[] = [];
    const q = params.get('q');
    const location = params.get('location');
    if (q) query.push(`q=${encodeURIComponent(q)}`);
    if (location) query.push(`location=${encodeURIComponent(location)}`);
    window.location.replace(query.length > 0 ? `/explore?${query.join('&')}` : '/explore');
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <p className="text-sm text-ink-secondary">Redirecting…</p>
    </main>
  );
}
