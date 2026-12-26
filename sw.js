// يفتح آخر نسخة من الموقع عند وجود نت، وآخر نسخة محفوظة بدونه. بيانات المستخدم لا تمر من هنا.
const CACHE = 'marko-v1';

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => cache.add(new Request('./', { cache: 'no-store' }))).catch(() => {}));
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') event.respondWith(openPage(event, url));
  else if (url.pathname.includes('/ocr/')) event.respondWith(openLibrary(request));
});

async function openPage(event, url) {
  const cache = await caches.open(CACHE), key = url.origin + url.pathname;
  const fresh = fetch(`${key}?t=${Date.now()}`, { cache: 'no-store' }).then(async response => {
    if (response.ok) await cache.put(key, response.clone());
    return response;
  });
  event.waitUntil(fresh.catch(() => {}));
  const saved = await cache.match(key);
  if (!saved) return fresh;
  // النت البطيء لا يعطّل فتح البرنامج
  return Promise.race([
    fresh.then(response => response.ok ? response : saved, () => saved),
    new Promise(resolve => setTimeout(() => resolve(saved), 4000))
  ]);
}

async function openLibrary(request) {
  const cache = await caches.open(CACHE), saved = await cache.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.status === 200) await cache.put(request, response.clone());
  return response;
}
