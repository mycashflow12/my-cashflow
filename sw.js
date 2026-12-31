const CACHE_NAME = 'growflow-pwa-v155';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=142',
  './idx-stocks.js?v=1',
  './us-stocks.js?v=1',
  './asset-journal-store.js?v=133',
  './asset-detail-ui.js?v=132',
  './chat-ai.js?v=130',
  './onboarding.js?v=8',
  './app.js?v=146',
  './manifest.webmanifest?v=8',
  './favicon.ico?v=3',
  './icons/favicon.png?v=3',
  './icons/logo-growflow.png?v=5',
  './icons/icon-192.png?v=5',
  './icons/icon-512.png?v=5',
  './icons/icon-maskable-192.png?v=6',
  './icons/icon-maskable-512.png?v=6',
  './icons/apple-touch-icon.png?v=3'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS.map((url) =>
          fetch(url, { cache: 'no-cache' })
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Always revalidate with GitHub Pages when online (bypassing 10-min HTTP cache), fallback to cache offline
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});
