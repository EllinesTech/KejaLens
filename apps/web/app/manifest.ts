import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KejaLens™',
    short_name: 'KejaLens',
    description: 'Kenya property, made clearer',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF7F2',
    theme_color: '#1B5E3B',
    icons: [
      {
        src: '/brand/icon.png',
        sizes: 'any',
        type: 'image/png',
      },
    ],
  };
}
