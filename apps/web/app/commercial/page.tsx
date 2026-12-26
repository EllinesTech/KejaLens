import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Commercial Properties in Kenya | KejaLens',
  description:
    'Office spaces, retail units, warehouses and industrial properties for rent and sale across Kenya. Find commercial real estate on KejaLens.',
  alternates: {
    canonical: 'https://kejalens.ellines.co.ke/commercial',
  },
  openGraph: {
    title: 'Commercial Properties in Kenya | KejaLens',
    description:
      'Office spaces, retail units, warehouses and industrial properties for rent and sale across Kenya.',
    url: 'https://kejalens.ellines.co.ke/commercial',
    siteName: 'KejaLens',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Commercial Properties in Kenya | KejaLens',
    description:
      'Office spaces, retail units, warehouses and industrial properties for rent and sale across Kenya.',
  },
};

import CommercialPage from './_CommercialPage';
export default function Page() {
  return <CommercialPage />;
}
