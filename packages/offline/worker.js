// Only the public lesson shell is available offline. Never intercept diary requests.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(version).then((cache) => cache.addAll(urls)))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('moy-mir-') && key !== version) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== location.origin || !urls.includes(url.pathname))
    return
  event.respondWith(
    caches
      .open(version)
      .then(async (cache) => (await cache.match(url.pathname)) || fetch(event.request)),
  )
})
