/* Pathshala service worker — hand-written, no build plugin.
 *
 * Caching strategy (audit C9):
 * - Navigations and index.html are NETWORK-FIRST, so a new deploy always
 *   reaches users instead of serving a stale cached shell.
 * - Hashed JS/CSS bundles (immutable per build) are CACHE-FIRST and are
 *   precached on install.
 * - Fonts, icons and the manifest are cached on first use (stale-while-
 *   revalidate) so the app still works fully offline.
 * - install() calls skipWaiting() and activate() calls clients.claim(),
 *   so a new worker takes over immediately instead of waiting for all
 *   tabs to close; main.tsx reloads once when the controller changes.
 *
 * CACHE_VERSION and PRECACHE_ASSETS are filled in at build time by the
 * `generate-service-worker` plugin in vite.config.ts, which derives the
 * version from the hashed bundle filenames — every build that changes a
 * bundle gets a fresh cache, and old caches are deleted on activate.
 * The placeholders below are only used if this file is served as-is
 * (dev); the production file in dist/ always has real values.
 */

const CACHE_VERSION = 'v2-9a8394ea';
const CACHE_NAME = `pathshala-${CACHE_VERSION}`;

// Filled in at build time with the hashed bundle filenames.
const PRECACHE_ASSETS = ['./assets/index-DwWewT2T.css', './assets/index-WMjuoPIW.js'];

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
  ...PRECACHE_ASSETS,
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

  const isNavigation =
    request.mode === 'navigate' ||
    url.pathname.endsWith('/index.html') ||
    url.pathname === '/' ||
    url.pathname.endsWith('/');

  // Network-first for navigations and index.html: a fresh deploy must win
  // over the cache. Fall back to the cached shell when offline.
  if (isNavigation) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }

  // Cache-first for versioned (hashed) bundles: the filename changes with
  // every build, so a cached entry can never be stale.
  const isHashedAsset = /\/assets\/[^/]+-[A-Za-z0-9_-]+\.(js|css)$/.test(url.pathname);
  if (isHashedAsset) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
    return;
  }

  // Everything else (fonts, icons, manifest): stale-while-revalidate —
  // serve the cache instantly when offline, refresh it in the background.
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => undefined);
      return (
        cached ??
        network.then(
          (response) => response ?? new Response('Offline', { status: 503, statusText: 'Offline' }),
        )
      );
    }),
  );
});
