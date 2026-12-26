import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Land for Sale in Kenya | KejaLens',
  description:
    'Discover agricultural, residential and commercial land parcels across Kenya\'s 47 counties. Find plots, farms and parcels on KejaLens.',
  alternates: {
    canonical: 'https://kejalens.ellines.co.ke/land',
  },
  openGraph: {
    title: 'Land for Sale in Kenya | KejaLens',
    description:
      'Discover agricultural, residential and commercial land parcels across Kenya\'s 47 counties.',
    url: 'https://kejalens.ellines.co.ke/land',
    siteName: 'KejaLens',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Land for Sale in Kenya | KejaLens',
    description:
      'Discover agricultural, residential and commercial land parcels across Kenya\'s 47 counties.',
  },
};

import LandPage from './_LandPage';
export default function Page() {
  return <LandPage />;
}
