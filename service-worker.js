/* RepCheck service worker — offline app shell (cache first, versioned).
   Bump VERSION on every release so clients get the "Új verzió" prompt. */
const VERSION = 'repcheck-v1.2.0';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './js/app.js',
  './js/router.js',
  './js/store.js',
  './js/ui.js',
  './js/pwa.js',
  './js/native.js',
  './js/timer.js',
  './js/nutrition.js',
  './js/program.js',
  './js/cookbook.js',
  './js/components.js',
  './js/gemini.js',
  './js/data/exercises.js',
  './js/figure/rig.js',
  './js/figure/props.js',
  './js/figure/motions.js',
  './js/figure/viewer.js',
  './js/vendor/three.min.js',
  './js/data/recipes.js',
  './js/views/onboarding.js',
  './js/views/today.js',
  './js/views/train.js',
  './js/views/recipes.js',
  './js/views/ai.js',
  './js/views/profile.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' bypasses the HTTP cache so a new version never stores stale files
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))));
  // do not skipWaiting automatically: the page asks the user first
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('repcheck-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // never touch cross-origin requests (Gemini API etc.)
  if (url.origin !== self.location.origin) return;

  // navigations: network first, cached shell as offline fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }

  // static assets: cache first (files change only with a new VERSION), network fallback
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => cached || fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
      }
      return res;
    }))
  );
});
