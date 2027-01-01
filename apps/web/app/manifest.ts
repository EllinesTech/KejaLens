import type { MetadataRoute } from 'next';
export const dynamic = 'force-static';
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KejaLens',
    short_name: 'KejaLens',
    description:
      'Discover rentals, homes, land and commercial property across Kenya. Kenya property, made clearer.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    // Brand ivory background matches the splash screen and app body background.
    background_color: '#F7F6F1',
    // Brand emerald: the KejaLens primary colour.
    theme_color: '#087653',
    icons: [
      // Standard any-purpose icons (transparent background, artwork fills the frame)
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      // Maskable icons: artwork centred with 10% padding (80% safe zone)
      // Used by Android adaptive icon system
      {
        src: '/brand/app-icon-maskable-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/brand/app-icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      // Apple Touch Icon
      {
        src: '/brand/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
