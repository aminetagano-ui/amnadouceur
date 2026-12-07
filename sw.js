/* Amna Douceur · service worker
   - Code (HTML/CSS/JS) : réseau d'abord (délai court), sinon version en cache
   - Polices, images, icônes : cache d'abord, puis mises en cache à la première visite
   - Hors connexion : l'application s'ouvre et reste utilisable
   Pour forcer une mise à jour chez tout le monde, changer VERSION ci-dessous. */
const VERSION = 'amna-douceur-v1';
const CORE = [
  './', 'index.html', 'styles.css', 'data.js', 'app.js', 'pwa.js', 'manifest.webmanifest',
  'assets/fonts/montserrat.woff2', 'assets/fonts/inter-regular.woff2', 'assets/fonts/inter-medium.woff2',
  'assets/fonts/inter-semibold.woff2', 'assets/fonts/logo.woff2',
  'assets/img/logo.png', 'assets/img/seg-femme.jpg',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/apple-touch-icon.png'
];
const NETWORK_TIMEOUT = 3000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('amna-douceur-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

function networkFirst(req, fallbackUrl) {
  return new Promise(resolve => {
    let done = false;
    const fromCache = () => caches.match(req, { ignoreSearch: true }).then(r => r || (fallbackUrl ? caches.match(fallbackUrl) : undefined));
    const timer = setTimeout(() => { fromCache().then(r => { if (r && !done) { done = true; resolve(r); } }); }, NETWORK_TIMEOUT);
    fetch(req).then(res => {
      clearTimeout(timer);
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      if (!done) { done = true; resolve(res); }
    }).catch(() => {
      clearTimeout(timer);
      fromCache().then(r => { if (!done) { done = true; resolve(r || new Response('Hors connexion', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })); } });
    });
  });
}

function cacheFirst(req) {
  return caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  }));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') { e.respondWith(networkFirst(req, 'index.html')); return; }
  if (/\/assets\//.test(url.pathname)) { e.respondWith(cacheFirst(req)); return; }
  if (/\.(?:html|css|js|webmanifest)$/.test(url.pathname)) { e.respondWith(networkFirst(req)); return; }
});
