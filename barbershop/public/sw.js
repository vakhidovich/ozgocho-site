'use strict';

/* USTA BARBER — service worker (PWA)
 * Statik fayllar keshlanadi (sayt internet bo'lmasa ham ochiladi va ko'rinadi),
 * bronlar API si esa doim tarmoqdan olinadi (eski vaqtlar ko'rsatilmasligi uchun). */

const CACHE = 'usta-barber-v2';
const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css?v=5',
  'js/theme-init.js?v=5',
  'js/api-config.js',
  'js/main.js?v=5',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'splash/iphone-1179x2556.png',
  'splash/iphone-1290x2796.png',
  'splash/iphone-1125x2436.png',
  'splash/iphone-828x1792.png',
  'splash/iphone-750x1334.png',
  'images/hero-barber.jpg',
  'images/barber-beard.jpg',
  'images/barber-scissors.jpg',
  'images/style-fade.jpg',
  'images/style-undercut.jpg',
  'images/style-pompadour.jpg',
  'images/style-buzz.jpg',
  'images/style-slick.jpg',
  'images/style-curly.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(ASSETS.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch (_) { return; }

  /* API: doim tarmoq (bron holati keshlanmaydi) */
  if (url.pathname.includes('/api/')) return;

  /* Sahifa navigatsiyasi: avval tarmoq, bo'lmasa keshlangan sayt */
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  /* Statika (css/js/rasm/shrift): keshlangan, fon jarayonida yangilanadi */
  if (['style', 'script', 'image', 'font'].includes(request.destination)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const fresh = fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }).catch(() => cached);
        return cached || fresh;
      })
    );
  }
});
