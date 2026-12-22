// Offline-Betrieb: App-Huelle und Lebensmittelliste aus dem Cache, Open Food Facts immer live.
const VERSION = 'p100-20261222b';
const HUELLE = ['./', 'index.html', 'css/app.css?v=20261222b', 'js/app.js?v=20261222b', 'js/rechner.js', 'js/tipps.js',
  'js/lebensmittel.js', 'daten/bls.json', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(HUELLE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.hostname.endsWith('openfoodfacts.org')) return;
  // Eigene Dateien: erst Netz (damit Updates ankommen), sonst Cache. Schriften: erst Cache.
  const schrift = url.hostname.includes('fonts.g');
  e.respondWith(schrift
    ? caches.match(e.request).then(t => t || fetch(e.request).then(a => { const k = a.clone(); caches.open(VERSION).then(c => c.put(e.request, k)); return a; }))
    : fetch(e.request).then(a => { if (a.ok && url.origin === location.origin) { const k = a.clone(); caches.open(VERSION).then(c => c.put(e.request, k)); } return a; })
        .catch(() => caches.match(e.request).then(t => t || caches.match('index.html'))));
});
