// The cache allowlist contains the public login shell and public learning resources only.
importScripts('/sw.js')
self.addEventListener('push', (event) => {
  event.waitUntil(
    self.registration.showNotification('Мой мир', {
      body: 'Есть обновления. Откройте школьный кабинет.',
      tag: 'mm-school',
      icon: '/mark.svg',
    }),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const tab = tabs.find((t) => new URL(t.url).pathname === '/school')
      if (tab) return tab.focus()
      return self.clients.openWindow('/school')
    })(),
  )
})
