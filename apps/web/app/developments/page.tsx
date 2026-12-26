import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'New Developments & Off-Plan Properties in Kenya | KejaLens',
  description:
    'Explore off-plan and newly completed residential developments from Kenya\'s leading developers. Find new builds across all 47 counties on KejaLens.',
  alternates: {
    canonical: 'https://kejalens.ellines.co.ke/developments',
  },
  openGraph: {
    title: 'New Developments & Off-Plan Properties in Kenya | KejaLens',
    description:
      'Explore off-plan and newly completed residential developments from Kenya\'s leading developers.',
    url: 'https://kejalens.ellines.co.ke/developments',
    siteName: 'KejaLens',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'New Developments & Off-Plan Properties in Kenya | KejaLens',
    description:
      'Explore off-plan and newly completed residential developments from Kenya\'s leading developers.',
  },
};

import DevelopmentsPage from './_DevelopmentsPage';
export default function Page() {
  return <DevelopmentsPage />;
}
