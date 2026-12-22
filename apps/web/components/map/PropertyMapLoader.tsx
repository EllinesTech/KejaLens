'use client';
import dynamic from 'next/dynamic';

const PropertyMapLoader = dynamic(() => import('./PropertyMap'), {
  ssr: false,
  loading: () => (
    <div className="h-60 rounded-xl bg-surface animate-pulse" aria-label="Loading map…" />
  ),
});

export default PropertyMapLoader;
