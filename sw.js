// Lets the installed game open and play with no connection. With one, every
// file is asked for afresh, so players always get the newest version, and the
// copy kept here is for when there is none.
importScripts('offlineFiles.js');

const KEPT = 'infinite-arcana';
const fresh = request => fetch(request, { cache: 'no-cache' }); // a cheap "not changed" when it hasn't

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(KEPT);
    await cache.addAll(self.GAME_FILES.map(file => new Request(file, { cache: 'no-cache' })));
    await self.skipWaiting();
  })());
});

// Files the game no longer has are let go. The tarot decks' pictures are kept
// as they are met, as there are far too many to take at once.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(KEPT), current = new Set(self.GAME_FILES.map(file => new URL(file, self.registration.scope).href));
    await Promise.all((await cache.keys()).filter(({ url }) => !current.has(url) && !url.startsWith(`${self.registration.scope}decks/`)).map(request => cache.delete(request)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event, { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== self.location.origin || request.cache === 'no-store') return; // no-store: a look at what is live (js/services/updates.js)
  const key = request.mode === 'navigate' ? self.registration.scope : origin + pathname;
  event.respondWith((async () => {
    try {
      const response = await fresh(request.mode === 'navigate' ? request.url : request);
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(KEPT).then(cache => cache.put(key, copy)));
      }
      return response;
    } catch {
      return await caches.match(key) || Response.error();
    }
  })());
});
