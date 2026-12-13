import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'KejaLens™ | Find. Rent. Buy. Invest.',
  description: 'Discover rentals, homes, land and commercial property across Kenya.',
  applicationName: 'KejaLens',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-KE"><body>{children}</body></html>;
}
