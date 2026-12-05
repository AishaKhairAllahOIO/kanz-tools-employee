import type { FirebaseApp } from 'firebase/app'
import type { Messaging } from 'firebase/messaging'

import { FIREBASE_CONFIG, FIREBASE_VAPID_KEY, USE_MOCK } from '@/shared/config/env'

import { notificationsApi } from '../api'

/**
 * Web push (FCM) plumbing, kept out of React.
 *
 * The Firebase SDK is loaded with dynamic `import()` so it stays out of the main
 * bundle and is fetched only for an employee who actually turns push on.
 *
 * Nothing here ever logs the device token.
 */

const SERVICE_WORKER_URL = '/firebase-messaging-sw.js'
const TOKEN_STORAGE_KEY = 'kanz.push.token'

export type PushSupport = 'ready' | 'unconfigured' | 'unsupported'

/** Whether this browser + build can do push at all. */
export function getPushSupport(): PushSupport {
  if (USE_MOCK || !FIREBASE_CONFIG) return 'unconfigured'
  if (
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    !('Notification' in window)
  ) {
    return 'unsupported'
  }
  return 'ready'
}

export function getPermission(): NotificationPermission {
  return typeof Notification === 'undefined' ? 'denied' : Notification.permission
}

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

function storeToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token)
    else localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Private mode: the token is simply re-read from FCM next time.
  }
}

let messagingPromise: Promise<Messaging> | null = null

async function getMessagingInstance(): Promise<Messaging> {
  if (!FIREBASE_CONFIG) throw new Error('PUSH_NOT_CONFIGURED')

  messagingPromise ??= (async () => {
    const [{ initializeApp, getApps }, { getMessaging }] = await Promise.all([
      import('firebase/app'),
      import('firebase/messaging'),
    ])
    const app: FirebaseApp = getApps()[0] ?? initializeApp(FIREBASE_CONFIG)
    return getMessaging(app)
  })()

  return messagingPromise
}

/**
 * Registers this browser for push and tells the backend.
 *
 * Must run from a tap the first time (the browser only shows the permission prompt for
 * a user gesture). Resolves to the resulting permission; the token is stored locally so
 * sign-out can unregister it.
 */
export async function enablePush(): Promise<NotificationPermission> {
  if (getPushSupport() !== 'ready') return getPermission()

  const permission =
    Notification.permission === 'default'
      ? await Notification.requestPermission()
      : Notification.permission
  if (permission !== 'granted') return permission

  const [{ getToken }, registration, messaging] = await Promise.all([
    import('firebase/messaging'),
    navigator.serviceWorker.register(SERVICE_WORKER_URL),
    getMessagingInstance(),
  ])
  await navigator.serviceWorker.ready

  const token = await getToken(messaging, {
    vapidKey: FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  })
  if (!token) return permission

  await notificationsApi.registerDeviceToken(token)
  storeToken(token)
  return permission
}

/**
 * Re-registers on app start when the employee already allowed notifications, because
 * the token can rotate and the server moves it to whoever is signed in now.
 */
let registrationRefreshed = false

export async function refreshPushRegistration(): Promise<void> {
  if (getPushSupport() !== 'ready' || getPermission() !== 'granted') return
  // Every screen mounts its own app bar, and so its own call to this. Once per page
  // load is enough: re-asking FCM and the backend on every navigation is wasted traffic.
  if (registrationRefreshed) return
  registrationRefreshed = true

  try {
    await enablePush()
  } catch (error) {
    registrationRefreshed = false
    throw error
  }
}

/**
 * Stops push for this device. Call BEFORE the session is cleared: the DELETE needs the
 * bearer token. Never throws, so sign-out can never be blocked by it.
 */
export async function disablePush(): Promise<void> {
  registrationRefreshed = false

  const token = readStoredToken()
  if (!token) return

  try {
    // Capped so a dead connection cannot hold the sign-out screen.
    await Promise.race([
      notificationsApi.unregisterDeviceToken(token),
      new Promise<void>((resolve) => setTimeout(resolve, 4_000)),
    ])
  } catch {
    // Offline or already gone. The server also drops tokens FCM reports invalid.
  }
  storeToken(null)
}

/** Calls `onMessage` while the app is open, so the bell refreshes instantly. */
export async function listenForegroundMessages(onMessage: () => void): Promise<() => void> {
  if (getPushSupport() !== 'ready') return () => undefined

  const [{ onMessage: subscribe }, messaging] = await Promise.all([
    import('firebase/messaging'),
    getMessagingInstance(),
  ])
  return subscribe(messaging, () => onMessage())
}
