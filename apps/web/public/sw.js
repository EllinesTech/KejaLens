/* KejaLens service worker — v3 (phase2-private-docs)
   Caching strategy:
   - Cache-First  : /_next/static/**, /brand/**, public images
   - Network-First : /explore, /search, /properties/**, all API responses
   - Passthrough  : /dashboard, /admin, /api/, /private-docs/, /login, /register,
                    /contact, /post-property, /account (never cached)
   Offline fallback document: /offline
*/
const CACHE_STATIC = 'keja-static-v3';
const CACHE_PAGES = 'keja-pages-v3';
const CACHE_DYNAMIC = 'keja-dynamic-v3';
const STATIC_MAX = 200;
const PAGES_MAX = 50;
const DYNAMIC_MAX = 100;

// Routes that must NEVER be cached — auth, payments, transactional, admin, private documents.
const NEVER_CACHE = [
  /\/dashboard/,
  /\/admin/,
  /\/api\//,
  /\/private-docs\//,
  /\/login/,
  /\/register/,
  /\/forgot-password/,
  /\/post-property/,
  /\/contact/,
  /\/(account)\//,
  /\/enquir/,
  /\/payment/,
];

// Long-lived static assets: Next.js build output + public brand assets.
const STATIC_PATTERN = /^\/_next\/static\//;
const PUBLIC_ASSETS_PATTERN = /^\/(brand|images|icons)\//;

// Pages that use stale-while-revalidate (editorial, non-transactional).
const SWR_PATTERN = /^\/(buy|rent|short-stay|commercial|land|developments|how-it-works|about|safety|help|careers|legal|terms|privacy|cookie)(\/|$)/;
const HOME_PATTERN = /^\/$/;

// Property listing detail and explore pages: always network-first so availability
// is never stale. Falls back to cache only when offline.
const NETWORK_FIRST_PATTERN = /^\/(search|properties|explore)(\/|$)/;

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

  // Never cache dashboard, admin, auth, payment, transactional routes.
  if (neverCache(url)) return;

  // Cache-First for static Next.js build assets (content-hashed, safe to cache forever).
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

  // Cache-First for public brand and image assets (logos, icons, photos).
  if (matchesPattern(url, PUBLIC_ASSETS_PATTERN)) {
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

  // Network-First for property search, explore and detail pages.
  // Property availability must always reflect the live catalogue.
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

  // Stale-While-Revalidate for public editorial / category pages.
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
});
