import axios from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'

import { ensureFreshSession, handleSessionExpired } from '@/shared/api/authBridge'
import { API_BASE_URL, API_TIMEOUT_MS } from '@/shared/config/env'
import { useSessionStore } from '@/shared/stores/sessionStore'

/**
 * The application's HTTP clients.
 *
 * There are deliberately TWO instances rather than one with a list of exempt URLs:
 *
 *  - `publicClient`  no interceptors at all. Used by every `@Public()` auth endpoint
 *                    (login, forgot-password, verify-otp, resend-otp, reset-password,
 *                    refresh-token). Because it has no interceptor, it is structurally
 *                    impossible for it to attach a Bearer token or to trigger a
 *                    refresh — so a refresh can never recurse into itself.
 *
 *  - `apiClient`     Bearer request interceptor + single-flight 401 refresh-and-retry.
 *                    Used by logout and by every protected endpoint.
 *
 * Rules that still hold:
 *  - Components never import either client. The only path is
 *      component -> feature hook -> feature api function -> client
 *  - Endpoint path strings live in feature `api/*.ts` modules, never here.
 */

/**
 * Two request-scoped flags, declared on Axios's own config type so they can be passed
 * to `apiClient.post(url, body, { skipAuthRefresh: true })` without casting.
 */
declare module 'axios' {
  interface AxiosRequestConfig {
    /** Opt this request out of refresh-and-retry. Set it on logout. */
    skipAuthRefresh?: boolean
    /** Set internally once a request has been replayed, so it can never loop. */
    authRetried?: boolean
  }
}

type RetryableConfig = InternalAxiosRequestConfig

function createClient() {
  return axios.create({
    baseURL: API_BASE_URL,
    timeout: API_TIMEOUT_MS,
    headers: { Accept: 'application/json' },
  })
}

/**
 * For public auth endpoints. Never carries credentials, never refreshes.
 * The refresh call itself runs on this instance.
 */
export const publicClient = createClient()

/** For authenticated endpoints. */
export const apiClient = createClient()

/* ------------------------------------------------------- request: bearer token */

/**
 * Refresh a little BEFORE the access token expires, not after the server has already
 * rejected it. Otherwise the first request after expiry is sent, fails with 401 (shown
 * as a red error in the console and a wasted round trip on mobile data), and is only
 * then replayed. The 401 path below stays as the safety net.
 */
const EXPIRY_SKEW_MS = 20_000
/** A wrong device clock must not turn "about to expire" into "refresh on every request". */
const MIN_PROACTIVE_GAP_MS = 30_000
let lastProactiveRefreshAt = 0

apiClient.interceptors.request.use(async (config) => {
  let { accessToken } = useSessionStore.getState()
  const { claims, refreshToken } = useSessionStore.getState()

  const isExpiring =
    claims?.exp !== undefined && claims.exp * 1000 - Date.now() < EXPIRY_SKEW_MS

  if (
    accessToken &&
    refreshToken &&
    isExpiring &&
    !config.skipAuthRefresh &&
    Date.now() - lastProactiveRefreshAt > MIN_PROACTIVE_GAP_MS
  ) {
    lastProactiveRefreshAt = Date.now()
    // Single-flight: concurrent requests share this one refresh. On failure the bridge
    // has already ended the session, so the request is abandoned.
    accessToken = await ensureFreshSession()
  }

  if (accessToken) {
    // The backend uses Passport's JWT bearer strategy; the scheme is always "Bearer".
    // The contract returns no `tokenType` field to echo back.
    config.headers.set('Authorization', `Bearer ${accessToken}`)
  }

  return config
})

/* -------------------------------------------- response: single-flight 401 retry */

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) {
      return Promise.reject(error)
    }

    const config = error.config as RetryableConfig | undefined

    // No config to replay, an explicit opt-out (logout), or an already-replayed
    // request: this 401 is final. One session-expired notice, then out.
    if (!config || config.skipAuthRefresh || config.authRetried) {
      if (!config?.skipAuthRefresh) handleSessionExpired()
      return Promise.reject(error)
    }

    config.authRetried = true

    try {
      // Every concurrent 401 awaits the SAME refresh promise. Sending two refresh
      // requests would rotate twice and trigger REFRESH_TOKEN_REUSE, which revokes
      // every session the employee has on the server.
      await ensureFreshSession()
    } catch (refreshError) {
      // ensureFreshSession has already run the session-expired handler.
      return Promise.reject(refreshError)
    }

    // The new token pair is persisted by now; the request interceptor reads it.
    return apiClient.request(config)
  },
)
