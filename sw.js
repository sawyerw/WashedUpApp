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

const CACHE_VERSION = 'washed-up-v17';

const APP_FILES = [
  './',
  './index.html',
  './manifest.json',
  './styles.css',
  './main.js',
  './js/router.js',
  './js/components/find-card.js',
  './js/pages/journal.js',
  './js/pages/add-find.js',
  './js/pages/find-detail.js',
  './js/pages/map.js',
  './js/pages/profile.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/avatar-default.svg',
  './icons/stickers/litter.svg',
  './icons/stickers/plant.svg',
  './icons/stickers/animal.svg',
  './icons/stickers/object.svg',
  './icons/stickers/cleaned.svg',
  './fonts/work-sans.woff2',
  './fonts/caveat.woff2',
  './js/db.js',
  './js/settings.js',
  './js/image-utils.js',
  './js/lazy-photos.js',
  './js/avatar.js',
  './js/badges.js',
  './js/sample-finds.js',
  './js/components/find-form.js',
  './js/components/confirm-dialog.js',
  './lib/leaflet/leaflet.css',
  './lib/leaflet/leaflet.js',
  './data/community.json',
  './data/community/bottle-pickup.jpg',
  './data/community/storm-trash.jpg',
  './data/community/sea-glass.jpg',
  './data/community/scallop-shells.jpg',
  './data/community/turtle-hatchlings.jpg',
  './data/community/dune-plant.jpg'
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

  // Only handle our own GET requests (not map tiles, which need internet anyway)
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
