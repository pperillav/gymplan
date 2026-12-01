/* Service worker de GymPlan · versión 6.1.0
   La app funciona sin conexión. Cuando se publica una versión nueva, la app la descarga en segundo plano
   y muestra "Hay una versión nueva"; al tocar Actualizar se recarga. Los datos del teléfono no se tocan.
   Este archivo lo genera tools/build.py. */
const VERSION = '6.1.0';
const CACHE = 'gymplan-v' + VERSION;
const SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-512-maskable.png",
  "./apple-touch-icon.png",
  "./img/shortcut-96.png",
  "./css/app.css",
  "./css/screens.css",
  "./js/anim/index.js",
  "./js/anim/moves-lower.js",
  "./js/anim/moves-upper.js",
  "./js/anim/props.js",
  "./js/anim/rig.js",
  "./js/data/content.js",
  "./js/data/ex-inferior.js",
  "./js/data/ex-superior.js",
  "./js/data/exercises.js",
  "./js/data/pict.js",
  "./js/engine/generator.js",
  "./js/engine/progression.js",
  "./js/engine/stats.js",
  "./js/engine/util.js",
  "./js/main.js",
  "./js/store.js",
  "./js/ui/anim.js",
  "./js/ui/bodymap.js",
  "./js/ui/device.js",
  "./js/ui/icons.js",
  "./js/ui/kit.js",
  "./js/ui/nav.js",
  "./js/vendor/preact-htm.js",
  "./js/views/home.js",
  "./js/views/library.js",
  "./js/views/onboarding.js",
  "./js/views/player.js",
  "./js/views/profile.js",
  "./js/views/progress.js",
  "./js/views/shared.js",
  "./js/views/train.js"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))));
});
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  if (d.type === 'GET_VERSION' && e.ports && e.ports[0]) e.ports[0].postMessage({version: VERSION});
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('gymplan-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(c => c.match('./index.html')).then(hit => hit || fetch(req)).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(req, {ignoreSearch: true})).then(hit => hit || fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});
