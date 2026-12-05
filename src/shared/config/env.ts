/**
 * Typed access to public build-time configuration.
 *
 * Only `VITE_*` variables reach the browser bundle, and everything in that bundle is
 * public. Never put a secret, token or key here.
 *
 * No `.env` file is committed. Provide values in a git-ignored `.env.local`.
 */

/**
 * Base URL for every API request.
 *
 * The backend mounts a global `api` prefix with URI versioning, so every path lives
 * under `/api/v1`. The fallback assumes a dev proxy or a same-origin deployment.
 */
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

/** Request timeout in milliseconds. Field users are on mobile data; fail fast and offer retry. */
export const API_TIMEOUT_MS = 15_000

/**
 * Serve every feature from its in-memory mock instead of the network.
 *
 * Read once, here, so no feature reads `import.meta.env` directly. Compared against
 * the string `'true'`: an env variable is always a string, and `Boolean('false')` is
 * `true`, which is the classic way to ship a mock build by accident.
 *
 * Each feature's `api/index.ts` reads `import.meta.env.VITE_USE_MOCK` itself rather than
 * importing this constant: a constant imported across modules is not folded before
 * tree-shaking, which would keep the mock data in the production bundle. This constant
 * is for runtime checks only (e.g. whether push can work).
 *
 * What the mocks deliberately do NOT exercise: Axios interceptors, bearer injection,
 * refresh-and-retry and the expired-session flow all sit below the api layer and are
 * bypassed entirely. Test those against the real backend.
 */
export const USE_MOCK: boolean = import.meta.env.VITE_USE_MOCK === 'true'

export const IS_DEV = import.meta.env.DEV

/**
 * The company location every outbound and return command is stamped with.
 *
 * `dispatch`, `return-pickup` and `company-arrival` all require a `companyLocationId`,
 * and the backend has NO endpoint an employee can call to list locations. Until one
 * exists the id comes from configuration.
 *
 * TODO(backend): replace with a picker once `GET /company-locations` (or the
 * employee's own base location on `/account/me`) is exposed.
 *
 * In development it falls back to the id the backend's development seed creates, so
 * a seeded database works without any setup. A mock build uses it too, since nothing
 * is sent anywhere. There is deliberately no fallback in a real production build: a wrong location id would be sent silently, so the screens
 * refuse to act instead.
 */
const DEV_SEED_COMPANY_LOCATION_ID = 'd3100000-0000-4000-8000-000000000321'

export const COMPANY_LOCATION_ID: string | undefined =
  import.meta.env.VITE_COMPANY_LOCATION_ID?.trim() ||
  (import.meta.env.DEV || USE_MOCK ? DEV_SEED_COMPANY_LOCATION_ID : undefined)

/**
 * Firebase web-app configuration for push notifications.
 *
 * `null` unless every value is present, so push is simply unavailable (the bell still
 * works by polling) instead of half-configured. These are public client identifiers,
 * not secrets; the service-account key lives only in the backend.
 */
const firebaseEnv = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
}

export const FIREBASE_VAPID_KEY: string = import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim() ?? ''

export const FIREBASE_CONFIG =
  firebaseEnv.apiKey &&
  firebaseEnv.authDomain &&
  firebaseEnv.projectId &&
  firebaseEnv.messagingSenderId &&
  firebaseEnv.appId &&
  FIREBASE_VAPID_KEY
    ? {
        apiKey: firebaseEnv.apiKey,
        authDomain: firebaseEnv.authDomain,
        projectId: firebaseEnv.projectId,
        messagingSenderId: firebaseEnv.messagingSenderId,
        appId: firebaseEnv.appId,
      }
    : null
