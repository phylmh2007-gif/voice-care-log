const APP_VERSION = '4.3.4';
const CACHE = 'voice-care-log-v4.3.4';
const ASSETS = [
  './',
  './index.html',
  './hwpx.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];
// 화면·기능을 이루는 핵심 파일은 항상 네트워크에서 새로 받는다(HTTP 캐시도 건너뜀).
function isCorePath(pathname) {
  if (pathname.endsWith('/')) return true;
  return /\/(index\.html|hwpx\.js|manifest\.json)$/.test(pathname);
}

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((u) => c.add(new Request(u, { cache: 'reload' })))))
      .catch(() => caches.open(CACHE).then((c) => c.addAll(ASSETS)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  const core = isCorePath(url.pathname);
  const network = core ? fetch(req, { cache: 'no-store' }) : fetch(req);
  e.respondWith(
    network
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: core }).then((r) => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});
