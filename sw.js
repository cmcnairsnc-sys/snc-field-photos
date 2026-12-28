const CACHE_NAME = 'snc-photos-v11';
const BASE = self.location.pathname.replace(/sw\.js$/, '');

// Install - take over immediately
self.addEventListener('install', (e) => {
  self.skipWaiting();
});

// Activate - delete old caches, claim all tabs
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch - network first, fall back to cache when offline
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.hostname !== location.hostname) return;

  e.respondWith(
    fetch(e.request).then(resp => {
      const clone = resp.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
      return resp;
    }).catch(() => {
      return caches.match(e.request) || caches.match(BASE + 'index.html');
    })
  );
});

// Background sync
self.addEventListener('sync', (e) => {
  if (e.tag === 'photo-sync') {
    e.waitUntil(
      self.clients.matchAll().then(clients => {
        clients.forEach(client => client.postMessage({ type: 'sync' }));
      })
    );
  }
});
