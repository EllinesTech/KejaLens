import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Properties for Sale in Kenya | KejaLens',
  description:
    'Browse houses, apartments, townhouses and villas for sale across all 47 counties in Kenya. Find your dream home on KejaLens.',
  alternates: {
    canonical: 'https://kejalens.ellines.co.ke/buy',
  },
  openGraph: {
    title: 'Properties for Sale in Kenya | KejaLens',
    description:
      'Browse houses, apartments, townhouses and villas for sale across all 47 counties in Kenya.',
    url: 'https://kejalens.ellines.co.ke/buy',
    siteName: 'KejaLens',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Properties for Sale in Kenya | KejaLens',
    description:
      'Browse houses, apartments, townhouses and villas for sale across all 47 counties in Kenya.',
  },
};

import BuyPage from './_BuyPage';
export default function Page() {
  return <BuyPage />;
}
