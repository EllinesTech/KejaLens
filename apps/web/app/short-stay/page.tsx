import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Short Stay Accommodation in Kenya | KejaLens',
  description:
    'Find furnished apartments, cottages and serviced units for nightly and weekly stays across Kenya. Book short-term accommodation on KejaLens.',
  alternates: {
    canonical: 'https://kejalens.ellines.co.ke/short-stay',
  },
  openGraph: {
    title: 'Short Stay Accommodation in Kenya | KejaLens',
    description:
      'Find furnished apartments, cottages and serviced units for nightly and weekly stays across Kenya.',
    url: 'https://kejalens.ellines.co.ke/short-stay',
    siteName: 'KejaLens',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Short Stay Accommodation in Kenya | KejaLens',
    description:
      'Find furnished apartments, cottages and serviced units for nightly and weekly stays across Kenya.',
  },
};

import ShortStayPage from './_ShortStayPage';
export default function Page() {
  return <ShortStayPage />;
}
