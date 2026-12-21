import type { Metadata, Viewport } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#1B5E3B',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'KejaLens™ | Find. Rent. Buy. Invest.',
  description: 'Discover rentals, homes, land and commercial property across Kenya.',
  applicationName: 'KejaLens',
  metadataBase: new URL('https://kejalens.ellines.co.ke'),
  icons: {
    icon: [
      { url: '/brand/icon-512.png', sizes: '32x32',  type: 'image/png' },
      { url: '/brand/icon-512.png', sizes: '48x48',  type: 'image/png' },
      { url: '/brand/icon-512.png', sizes: '64x64',  type: 'image/png' },
      { url: '/brand/icon-512.png', sizes: '128x128', type: 'image/png' },
      { url: '/brand/icon-512.png', sizes: '192x192', type: 'image/png' },
      { url: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/brand/icon-512.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: '/brand/icon-512.png',
  },
  openGraph: {
    title: 'KejaLens™ | Find. Rent. Buy. Invest.',
    description: 'Discover rentals, homes, land and commercial property across Kenya.',
    siteName: 'KejaLens™',
    images: ['/brand/logo.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KejaLens™ | Find. Rent. Buy. Invest.',
    description: 'Discover rentals, homes, land and commercial property across Kenya.',
    images: ['/brand/logo.png'],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-KE" className={`${inter.variable} ${playfair.variable}`}>
      <body>{children}</body>
    </html>
  );
}
