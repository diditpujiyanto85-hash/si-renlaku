/* Service worker: aset statis cache-dulu + segarkan di latar; API GAS TIDAK pernah di-cache. Naikkan VERSI tiap rilis. */
var VERSI = 'renlaku-1.0.0';
var ASET = ['./', 'index.html', 'css/style.css?v=1.0.0', 'js/config.js?v=1.0.0', 'js/ikon.js?v=1.0.0', 'js/inti.js?v=1.0.0', 'js/halaman.js?v=1.0.0', 'manifest.json', 'icon.svg'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;           /* script.google.com & font: biarkan jaringan */
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(function () { return caches.match('index.html'); })); return; }
  e.respondWith(caches.match(e.request).then(function (hit) {
    var jar = fetch(e.request).then(function (r) { if (r.ok) caches.open(VERSI).then(function (c) { c.put(e.request, r.clone()); }); return r; }).catch(function () { return hit; });
    return hit || jar;
  }));
});
