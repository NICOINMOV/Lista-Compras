// Copia sin conexión de Lista de compras. Solo toca sus propios archivos (las otras apps comparten dominio).
const PREFIJO = 'lista-compras-';
const CACHE = PREFIJO + 'v6';
const ARCHIVOS = ['./', './index.html', './manifest.json', './icon-32.png', './icon-180.png', './icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIJO) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function responder(req) {
  const cache = await caches.open(CACHE);
  const guardada = (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true }))
    || (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
  const red = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async (r) => {
    // Safari no acepta respuestas redirigidas
    const limpia = r.redirected ? new Response(await r.blob(), { status: r.status, headers: r.headers }) : r;
    if (limpia.ok) await cache.put(req.url, limpia.clone());
    else if (guardada) return guardada;
    return limpia;
  });
  if (!guardada) return red;
  // Con red lenta o sin salida, abre con lo guardado a los 4 segundos
  const espera = new Promise((ok) => setTimeout(() => ok(guardada), 4000));
  return Promise.race([red.catch(() => guardada), espera]);
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(responder(e.request));
});
