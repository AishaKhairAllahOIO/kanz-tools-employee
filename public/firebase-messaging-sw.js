/*
 * Service worker for web push (Firebase Cloud Messaging).
 *
 * It uses the standard Push API directly instead of the Firebase SDK, so it needs no
 * configuration and no network at install time. FCM delivers a JSON payload shaped like
 * { notification: { title, body }, data: { notificationType, referenceId } }.
 *
 * Text is shown as the server sent it (English); the in-app list shows the Arabic copy.
 * Tapping opens the app on the matching screen.
 */

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    return
  }

  const notification = payload.notification || {}
  const data = payload.data || {}
  const title = notification.title || 'كنز تولز'

  event.waitUntil(
    (async () => {
      // When the employee is actually looking at the app (its window has focus), the
      // in-page listener refreshes the bell; a system banner on top would be noise.
      // A window that is merely visible behind another app still gets the banner.
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      if (windows.some((client) => client.focused)) return

      await self.registration.showNotification(title, {
        body: notification.body || '',
        icon: '/favicon.svg',
        badge: '/favicon.svg',
        dir: 'auto',
        data,
      })
    })(),
  )
})

function targetFor(data) {
  if (data.notificationType === 'ORDER_ASSIGNED' && data.referenceId) {
    return '/orders/' + data.referenceId + '/delivery'
  }
  if (data.notificationType === 'RETURN_ASSIGNED') return '/tasks?type=RETURN_PICKUP'
  return '/tasks'
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = targetFor(event.notification.data || {})

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const client of windows) {
        if ('focus' in client) {
          await client.focus()
          if ('navigate' in client) await client.navigate(target)
          return
        }
      }
      await self.clients.openWindow(target)
    })(),
  )
})
