// Offline support: pages are network-first (so new deploys show up at once),
// everything else is cache-first and refreshed in the background.
const VERSION = 'quanta-v1';
const CORE = [
  './', './play/', './css/base.css', './css/app.css', './css/landing.css',
  './js/app.js', './js/landing.js', './js/runtime.js', './js/audio.js', './js/gl/sim.js',
  './js/engine/rule.js', './js/engine/life.js', './js/engine/evolver.js', './js/engine/world.js', './js/engine/music.js',
  './fonts/STIXTwoText-normal.woff2', './fonts/STIXTwoText-italic.woff2', './fonts/STIXTwoText-normal-greek.woff2',
  './fonts/STIXTwoText-italic-greek.woff2', './fonts/HankenGrotesk-normal.woff2',
  './assets/icon.svg', './assets/icon-192.png', './manifest.webmanifest',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(VERSION).then((c) => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match('./play/'))));
    return;
  }
  if (/\.(mp4|webm)$/.test(req.url)) return; // let the browser stream video with range requests
  e.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    });
    return hit || net;
  }));
});
