/* Offline support. Network first, so a new version shows on the next load; the cache is only used offline.
   (It used to serve the cached copy first, so the first load after an update still ran the old code.) */
var CACHE = 'benzene-clicker-v6';
var FILES = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/format.js', 'js/achievements.js', 'js/story.js', 'js/art.js', 'js/engine.js', 'js/scenes.js', 'js/news.js', 'js/i18n.js', 'js/lang/ja.js', 'js/lang/zh.js', 'js/sound.js', 'js/wiki.js', 'js/ui.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
    return res;
  }).catch(function () {
    return caches.open(CACHE).then(function (c) { return c.match(e.request); }).then(function (hit) { return hit || Response.error(); });
  }));
});
