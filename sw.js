/* Pathshala service worker — hand-written, no build plugin.
 * Strategy: precache the app shell on install; runtime cache-first for
 * same-origin GET requests, with a network fallback. Navigations fall back
 * to the cached index.html when offline.
 * Bump CACHE_VERSION to force clients onto a fresh cache. */

const CACHE_VERSION = 'v1';
const CACHE_NAME = `pathshala-${CACHE_VERSION}`;

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './fonts/hind-siliguri-bengali-400.woff2',
  './fonts/hind-siliguri-bengali-500.woff2',
  './fonts/hind-siliguri-bengali-600.woff2',
  './fonts/hind-siliguri-bengali-700.woff2',
  './fonts/hind-siliguri-latin-400.woff2',
  './fonts/hind-siliguri-latin-500.woff2',
  './fonts/hind-siliguri-latin-600.woff2',
  './fonts/hind-siliguri-latin-700.woff2',
  './fonts/plus-jakarta-sans-latin-400.woff2',
  './fonts/plus-jakarta-sans-latin-500.woff2',
  './fonts/plus-jakarta-sans-latin-600.woff2',
  './fonts/plus-jakarta-sans-latin-700.woff2',
  './fonts/plus-jakarta-sans-latin-800.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  // Only handle same-origin requests; let everything else go to the network.
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => {
          // Offline: serve the cached app shell for page navigations.
          if (request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        });
    }),
  );
});
