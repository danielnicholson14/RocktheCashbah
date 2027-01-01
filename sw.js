// Keeps the app's own files so it opens quickly. It never stores money data.
// When you change files, bump VERSION here, APP_VERSION in app.js and ?v= in index.html.
const VERSION = 'cashboard-v12';
const FILES = ['./', 'index.html', 'app.js', 'store.js', 'rules.js', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cashboard-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || Response.error())));
});
