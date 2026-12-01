// Esta app ya no usa copia sin conexión: este archivo solo retira la versión anterior.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('lista-compras-')).map((k) => caches.delete(k))))
      .then(() => self.registration.unregister())
  );
});
