// =========================================================
// sw.js – service worker
// Makes the app installable and lets it open offline.
//
// Strategy: NETWORK FIRST, cache as backup.
//   Online  → always get the newest files (no stale code while developing)
//   Offline → fall back to the last saved copy
//
// When you add a new file the app needs offline, add it to APP_FILES
// and bump CACHE_VERSION.
// =========================================================

const CACHE_VERSION = 'washed-up-v1';

const APP_FILES = [
  './',
  './index.html',
  './manifest.json',
  './styles.css',
  './main.js',
  './js/router.js',
  './js/pages/journal.js',
  './js/pages/add-find.js',
  './js/pages/find-detail.js',
  './js/pages/map.js',
  './js/pages/profile.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

// Install: save the app files
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_FILES)));
  self.skipWaiting();
});

// Activate: delete caches from older versions
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

// Fetch: try the network, fall back to the cache
self.addEventListener('fetch', (event) => {
  const request = event.request;

  // Only handle our own GET requests (not the AI API or map tiles)
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
        return response;
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html')))
  );
});
