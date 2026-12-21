/* KejaLens service worker.
   Present so installed PWAs (Chrome install criteria) have a fetch handler.
   Strategy: network-first passthrough with no caching, so the app always
   serves fresh content and nothing is stored between sessions. */
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request));
});
