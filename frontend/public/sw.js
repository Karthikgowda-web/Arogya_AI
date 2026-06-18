// ─── Aarogya AI Service Worker ─────────────────────────────────────────────
// Version: v3 — Network-first strategy so dev changes always show immediately.
// Cache is only used as a fallback when the user is truly offline.

const CACHE_NAME = 'aarogya-cache-v3';
const STATIC_ASSETS = ['/manifest.json', '/favicon.svg'];

// ── Install: pre-cache only lightweight static assets (not JS/CSS bundles) ──
self.addEventListener('install', (event) => {
  // Skip waiting so this SW activates immediately without waiting for old tabs
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
});

// ── Activate: delete ALL old caches so stale bundles never block updates ─────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          }
        })
      )
    ).then(() => self.clients.claim()) // Take control of all open tabs immediately
  );
});

// ── Fetch: Network-first — always try the network, fall back to cache ─────────
self.addEventListener('fetch', (event) => {
  // Pass through non-GET requests and backend API calls unchanged
  if (event.request.method !== 'GET' || event.request.url.includes('/api/')) {
    return;
  }

  // JS/CSS bundles from Vite's /assets/ path: always network-first, no caching
  // This guarantees HMR and production updates are never blocked by a stale bundle
  if (event.request.url.includes('/assets/')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // For everything else (HTML, manifest, icons): network-first, cache as fallback
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // Only cache successful, same-origin responses
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === 'basic'
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Only use cache when offline
        return caches.match(event.request);
      })
  );
});
