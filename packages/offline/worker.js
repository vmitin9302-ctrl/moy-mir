// The school and the standalone practice use separate public application shells.
const school = self.location.pathname === '/push.js'
const prefix = school ? 'mm-login-' : 'mm-practice-'
const current = prefix + version
const resources = urls.map((path) => (school && path === '/' ? '/school' : path))
const allow = new Set(resources)
// Preload the entire speech board, including every topic, before the first offline session.
// Keep farm and alphabet available at first install. Further 3D meshes load by world.
// All stories have lightweight illustrations even before the optional full download.
const boot = resources.filter(
  (path) =>
    (!path.endsWith('.glb') && !path.endsWith('.bin')) ||
    /\/voice-(urgent|sample|cards)-/.test(path) ||
    /\/(luchik|tosha|poppy|catfish|house|juice|smoke|bridge|cheese|em|es|de)\.web-/.test(path),
)
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(current).then((cache) => cache.addAll(boot)))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if ((key.startsWith(prefix) && key !== current) || (!school && key.startsWith('moy-mir-')))
          await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const u = new URL(event.request.url)
  if (
    event.request.method !== 'GET' ||
    u.origin !== location.origin ||
    u.search ||
    !allow.has(u.pathname)
  )
    return
  event.respondWith(
    (async () => {
      const cache = await caches.open(current)
      const hit = await cache.match(u.pathname)
      if (hit) return hit
      const response = await fetch(event.request)
      if (response.ok && !response.redirected && response.type === 'basic')
        await cache.put(u.pathname, response.clone()).catch(() => {})
      return response
    })(),
  )
})
self.addEventListener('message', (event) => {
  const port = event.ports[0]
  if (!port || event.data?.kind !== 'library') return
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(current)
        let count = 0
        for (let i = 0; i < resources.length; i += 6) {
          const batch = resources.slice(i, i + 6)
          const missing = (
            await Promise.all(batch.map(async (key) => ((await cache.match(key)) ? null : key)))
          ).filter(Boolean)
          if (missing.length) await cache.addAll(missing)
          count += batch.length
          port.postMessage({ count, total: resources.length })
        }
        port.postMessage({ done: true })
      } catch {
        port.postMessage({ done: false })
      } finally {
        port.close()
      }
    })(),
  )
})
