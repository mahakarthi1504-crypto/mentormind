// Network first, so new versions always load. Falls back to cache when offline.
const CACHE = 'mentormind-v2';
const FILES = ['./', 'index.html', 'login.html', 'student.html', 'mentor.html', 'assessment.html', 'chat.html', 'js/chat.js', 'js/avatar.js',
  'css/style.css', 'js/firebase.js', 'js/auth.js', 'js/login.js', 'js/student.js', 'js/mentor.js',
  'js/assessment.js', 'js/questions.js', 'js/scoring.js', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return; // Firebase calls go straight to the network
  e.respondWith(
    fetch(req).then(function (res) {
      const copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () { return caches.match(req); })
  );
});
