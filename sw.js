/* Service Worker des Notebook-Lesers: macht die App offline nutzbar.
   App-Dateien: erst Netz (damit Updates sofort ankommen), sonst Cache.
   Schrift von Google Fonts: erst Cache, sonst Netz. */
const VERSION = 'v2';
const APP_CACHE = 'notebook-leser-app-' + VERSION;
const FONT_CACHE = 'notebook-leser-fonts';
const APP_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP_CACHE).then(c => c.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('notebook-leser-app-') && k !== APP_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONT_CACHE).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }

  if (url.origin !== self.location.origin) return;

  e.respondWith((async () => {
    const c = await caches.open(APP_CACHE);
    try {
      // no-cache: beim Server nachfragen (304 ist billig), damit Updates sofort ankommen
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok && !url.search) c.put(req, res.clone());
      return res;
    } catch (err) {
      const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await c.match('./index.html'));
      if (hit) return hit;
      throw err;
    }
  })());
});
