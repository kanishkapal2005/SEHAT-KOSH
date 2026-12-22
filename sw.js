/**
 * SehatKosh - Service Worker for Offline PWA Support
 * Caches essential shell assets and emergency offline health guides.
 */

const CACHE_NAME = 'sehatkosh-v1.2';
const STATIC_ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './js/translations.js',
  './js/offline-store.js',
  './js/app.js',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SehatKosh SW] Pre-caching static assets for offline use');
      return cache.addAll(STATIC_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Offline-first strategy for static assets
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((networkResponse) => {
        // Cache external fonts/styles dynamically if needed
        return networkResponse;
      }).catch(() => {
        // Fallback to cached index.html if offline
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
