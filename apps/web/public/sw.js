/* KejaLens service worker — Task 20.1
   Caching strategy:
   - Cache-First  : /_next/static/** (long-lived static assets)
   - Stale-While-Revalidate : public category pages
   - Network-First : /search, /properties/**
   - Passthrough  : /dashboard, /admin, /api (never cached)
   Offline fallback document: /offline
*/

const CACHE_STATIC = 'keja-static-v1';
const CACHE_PAGES = 'keja-pages-v1';
const CACHE_DYNAMIC = 'keja-dynamic-v1';

const STATIC_MAX = 200;
const PAGES_MAX = 50;
const DYNAMIC_MAX = 100;

const NEVER_CACHE = [/\/dashboard/, /\/admin/, /\/api\//];

const STATIC_PATTERN = /^\/_next\/static\//;
const SWR_PATTERN = /^\/(buy|rent|short-stay|commercial|land|developments)(\/|$)/;
const HOME_PATTERN = /^\/$/;
const NETWORK_FIRST_PATTERN = /^\/(search|properties)(\/|$)/;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_STATIC).then(() => {}));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_STATIC && k !== CACHE_PAGES && k !== CACHE_DYNAMIC)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function matchesPattern(url, pattern) {
  const path = new URL(url).pathname;
  return pattern.test(path);
}

function neverCache(url) {
  const path = new URL(url).pathname;
  return NEVER_CACHE.some((p) => p.test(path));
}

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxEntries) {
    await cache.delete(keys[0]);
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = request.url;

  // Never cache dashboard, admin, api routes
  if (neverCache(url)) return;

  // Cache-First for static assets
  if (matchesPattern(url, STATIC_PATTERN)) {
    event.respondWith(
      caches.open(CACHE_STATIC).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) {
          cache.put(request, response.clone());
          trimCache(CACHE_STATIC, STATIC_MAX);
        }
        return response;
      }),
    );
    return;
  }

  // Stale-While-Revalidate for public category and home pages
  if (matchesPattern(url, HOME_PATTERN) || matchesPattern(url, SWR_PATTERN)) {
    event.respondWith(
      caches.open(CACHE_PAGES).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response.ok) {
              cache.put(request, response.clone());
              trimCache(CACHE_PAGES, PAGES_MAX);
            }
            return response;
          })
          .catch(() => null);
        return cached || networkPromise || caches.match('/offline');
      }),
    );
    return;
  }

  // Network-First for search and property detail pages
  if (matchesPattern(url, NETWORK_FIRST_PATTERN)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            caches.open(CACHE_DYNAMIC).then((cache) => {
              cache.put(request, response.clone());
              trimCache(CACHE_DYNAMIC, DYNAMIC_MAX);
            });
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || (await caches.match('/offline'));
        }),
    );
    return;
  }
});
