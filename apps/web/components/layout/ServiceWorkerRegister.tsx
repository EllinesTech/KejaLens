'use client';

import Script from 'next/script';

/* Registers the minimal no-cache service worker (public/sw.js) required for
   the Chrome PWA install prompt. */
export default function ServiceWorkerRegister() {
  return (
    <Script id="service-worker-register" strategy="afterInteractive">
      {`if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  });
}`}
    </Script>
  );
}
