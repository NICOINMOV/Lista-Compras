const CACHE = 'lista-compras-v5';
const ASSETS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Safari muestra la pantalla en blanco o con error si recibe una respuesta redirigida.
async function clean(res) {
  if (!res.redirected) return res;
  return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers });
}

// Primero la red; si falla, la copia guardada. Nunca responde vacío.
async function load(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await clean(await fetch(req.url, { cache: 'no-cache' }));
    if (res.ok) {
      cache.put(req, res.clone()).catch(() => {});
      return res;
    }
    return (await cache.match(req, { ignoreSearch: true })) || res;
  } catch (err) {
    const saved = (await cache.match(req, { ignoreSearch: true })) ||
      (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
    return saved || Response.error();
  }
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(load(e.request));
});
