import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Houses & Apartments for Rent in Kenya | KejaLens',
  description:
    'Find rental homes — apartments, houses, studios and townhouses for rent across all 47 counties in Kenya. Search in KES on KejaLens.',
  alternates: {
    canonical: 'https://kejalens.ellines.co.ke/rent',
  },
  openGraph: {
    title: 'Houses & Apartments for Rent in Kenya | KejaLens',
    description:
      'Find rental homes — apartments, houses, studios and townhouses for rent across all 47 counties in Kenya.',
    url: 'https://kejalens.ellines.co.ke/rent',
    siteName: 'KejaLens',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Houses & Apartments for Rent in Kenya | KejaLens',
    description:
      'Find rental homes — apartments, houses, studios and townhouses for rent across all 47 counties in Kenya.',
  },
};

import RentPage from './_RentPage';
export default function Page() {
  return <RentPage />;
}
