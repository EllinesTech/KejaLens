import type { Metadata, Viewport } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import ServiceWorkerRegister from '../components/layout/ServiceWorkerRegister';
import SplashScreen from '../components/layout/SplashScreen';
import InstallPrompt from '../components/layout/InstallPrompt';
import { AuthProvider } from '../lib/auth-context';
import { CookieConsentBanner } from '../components/consent/CookieConsentBanner';
import { FloatingCommLoader } from '../components/communication/FloatingCommLoader';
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
  themeColor: '#087653',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'KejaLens™ | Find. Rent. Buy. Invest.',
  description: 'Discover rentals, homes, land and commercial property across Kenya.',
  applicationName: 'KejaLens',
  metadataBase: new URL('https://kejalens.ellines.co.ke'),
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'KejaLens',
  },
  other: {
    'apple-mobile-web-app-capable': 'yes',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', type: 'image/x-icon' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/brand/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/favicon.ico',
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

/* iOS launch screens (apple-touch-startup-image): the Emerald City square
   icon centered on the brand background (#FAF7F2), matching the manifest
   background_color for a seamless launch. Media queries match common
   iPhone/iPad viewport sizes in portrait orientation. */
const appleStartupImages: { href: string; media: string }[] = [
  {
    href: '/brand/splash/splash-1290x2796.png',
    media: '(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)',
  },
  {
    href: '/brand/splash/splash-1284x2778.png',
    media: '(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3)',
  },
  {
    href: '/brand/splash/splash-1179x2556.png',
    media: '(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3)',
  },
  {
    href: '/brand/splash/splash-1170x2532.png',
    media: '(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3)',
  },
  {
    href: '/brand/splash/splash-1125x2436.png',
    media: '(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3)',
  },
  {
    href: '/brand/splash/splash-828x1792.png',
    media: '(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2)',
  },
  {
    href: '/brand/splash/splash-750x1334.png',
    media: '(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2)',
  },
  {
    href: '/brand/splash/splash-640x1136.png',
    media: '(device-width: 320px) and (device-height: 568px) and (-webkit-device-pixel-ratio: 2)',
  },
  {
    href: '/brand/splash/splash-2048x2732.png',
    media: '(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2)',
  },
  {
    href: '/brand/splash/splash-1668x2388.png',
    media: '(device-width: 834px) and (device-height: 1194px) and (-webkit-device-pixel-ratio: 2)',
  },
  {
    href: '/brand/splash/splash-1536x2048.png',
    media: '(device-width: 768px) and (device-height: 1024px) and (-webkit-device-pixel-ratio: 2)',
  },
];

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-KE" className={`${inter.variable} ${playfair.variable}`}>
      <body>
        <AuthProvider>
          <SplashScreen />
          {appleStartupImages.map(({ href, media }) => (
            <link key={href} rel="apple-touch-startup-image" href={href} media={media} />
          ))}
          {children}
          <CookieConsentBanner />
          <FloatingCommLoader />
          <InstallPrompt />
          <ServiceWorkerRegister />
        </AuthProvider>
      </body>
    </html>
  );
}
