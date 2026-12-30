// Lets the app open even with no internet. Bump VERSION when files change.
var VERSION = 'liftlog-v98';
var FILES = ['./', 'index.html', 'style.css', 'app.js', 'guides.js', 'i18n.js', 'guides-i18n.js', 'config.js', 'notes-import.js', 'ai-import.js', 'sync-merge.js', 'names.js', 'workout.js', 'gyms.js', 'fx.js', 'coach.js', 'looks.js', 'cycle.js', 'research.js', 'cycle-import.js', 'cheers.js', 'overload.js', 'share-card.js', 'wrapped.js', 'wrapped-show.js', 'wrapped-show.css', 'manifest.json',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});
// Network first (so updates show up), fall back to the saved copy when offline.
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  // Only cache the app itself and the sign-in library, never cloud data.
  var host = new URL(e.request.url).host;
  if (host !== self.location.host && host !== 'cdn.jsdelivr.net') return;
  // The optional AI helper's big files keep their own cache (see ai-import.js).
  if (/\/npm\/(?:@huggingface|onnxruntime)/.test(e.request.url)) return;
  // no-cache: always ask the server for the newest copy (not the browser's 10-minute cache).
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (res) {
    var copy = res.clone();
    caches.open(VERSION).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true });
  }));
});
