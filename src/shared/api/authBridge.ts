import { useSessionStore } from '@/shared/stores/sessionStore'
import type { SessionPair } from '@/shared/types/api'

/**
 * The auth bridge.
 *
 * ## Why this exists
 *
 * The Axios interceptor lives in `shared` and must call `POST /auth/refresh-token`,
 * whose API function lives in `features/auth`. `shared` may never import `features`
 * (enforced by `no-restricted-imports` in eslint.config.js).
 *
 * So `shared` owns the *mechanism* — single-flight sequencing, persistence ordering,
 * and the one session-expired handler — while the `app` layer injects the
 * *implementation* once at startup (`app/setupAuthBridge.ts`). `app` is allowed to
 * import from `features`, so the dependency direction stays app -> features -> shared.
 *
 * ## Single-flight contract
 *
 * At most one refresh request is ever in flight. Concurrent 401s all await the same
 * promise. This is not an optimization: the backend rotates the refresh token on every
 * successful call, and replaying a rotated token returns REFRESH_TOKEN_REUSE, which revokes
 * EVERY session the user has. A duplicate refresh would sign the employee out of all
 * their devices.
 */

/** Exchanges a refresh token for a rotated pair. Implemented in `features/auth`. */
export type RefreshSessionFn = (refreshToken: string) => Promise<SessionPair>

/** Clears state, clears the query cache and navigates to login. Implemented in `app`. */
export type SessionExpiredFn = () => void

interface AuthBridge {
  refreshSession: RefreshSessionFn
  onSessionExpired: SessionExpiredFn
}

let bridge: AuthBridge | null = null

/** Module-level, so every caller shares one refresh. */
let inFlightRefresh: Promise<string> | null = null

/** Guards against a burst of failures producing a burst of notices. */
let expiryHandled = false

/**
 * Register the implementations. Called exactly once, from the app layer, before render.
 */
export function configureAuthBridge(implementation: AuthBridge): void {
  bridge = implementation
}

/**
 * The ONE session-expired handler. Every transport calls this and nothing else.
 *
 * Idempotent within a burst: ten simultaneous failures produce one notice and one
 * navigation. The latch reopens as soon as a new session is stored.
 */
export function handleSessionExpired(): void {
  if (expiryHandled) return
  expiryHandled = true

  inFlightRefresh = null
  bridge?.onSessionExpired()
}

/** Re-arms the expiry latch once the employee is signed in again. */
export function resetSessionExpiryLatch(): void {
  expiryHandled = false
}

/**
 * Resolve with a usable access token, refreshing at most once across all callers.
 *
 * Order matters: the rotated pair is persisted BEFORE this resolves, so every waiter
 * that replays its request reads the new token, never the dead one.
 */
export function ensureFreshSession(): Promise<string> {
  if (inFlightRefresh) return inFlightRefresh

  inFlightRefresh = runRefresh().finally(() => {
    inFlightRefresh = null
  })

  return inFlightRefresh
}

async function runRefresh(): Promise<string> {
  const currentBridge = bridge

  if (!currentBridge) {
    // A programming error: a protected request fired before the app wired the bridge.
    handleSessionExpired()
    throw new Error('Auth bridge is not configured. Call configureAuthBridge() at startup.')
  }

  const { refreshToken } = useSessionStore.getState()

  if (!refreshToken) {
    handleSessionExpired()
    throw new Error('No refresh token available.')
  }

  try {
    const session = await currentBridge.refreshSession(refreshToken)

    // Persist BOTH rotated tokens before anyone retries. The old refresh token is
    // already dead on the server at this point.
    useSessionStore.getState().setSession(session)
    resetSessionExpiryLatch()

    return session.accessToken
  } catch (error) {
    // REFRESH_TOKEN_INVALID / _EXPIRED / _REUSE all land here, and all mean the
    // same thing to the employee: sign in again.
    handleSessionExpired()
    throw error
  }
}
