import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { decodeAccessToken, hasEmployeeRole } from '@/shared/lib/accessToken'
import type { AccessTokenClaims } from '@/shared/lib/accessToken'
import type { SessionPair } from '@/shared/types/api'

/**
 * The authenticated session.
 *
 * This is the ONLY global client state in the application. Everything else belongs in
 * React Query (server data), React Hook Form (form state), the URL (shareable state)
 * or local `useState`.
 *
 * It lives in `shared` because the Axios interceptor must read the access token
 * outside React, via `useSessionStore.getState()`.
 *
 * ## No user object
 *
 * `POST /auth/login` returns a `SessionPair` and nothing else — no profile, no roles.
 * The account's name and phone come from `GET /account/me` through React Query, and
 * the role claims are decoded from the access token into `claims`.
 *
 * `claims` is derived from `accessToken` and is written only by `setSession`, so the
 * two cannot drift. It is persisted alongside the token purely to avoid decoding on
 * every read; rehydration restores both together.
 *
 * ## Storage decision and its risk
 *
 * The API returns both tokens in the response body, so an httpOnly cookie is not on
 * offer: the frontend has to hold them. They are persisted to `localStorage` so a
 * reload does not sign the employee out mid-shift.
 *
 * `localStorage` is readable by any script that executes on this origin, so a
 * successful XSS would expose both tokens. Accepted deliberately, and mitigated by:
 * persisting nothing beyond the session, never logging a token, never putting one in
 * a URL, and short access-token lifetimes with server-side refresh rotation. Revisit
 * if the backend ever offers a cookie-based session.
 */

interface SessionState {
  accessToken: string | null
  refreshToken: string | null
  expiresIn: number | null
  refreshExpiresIn: number | null
  /** Decoded from `accessToken`. For rendering decisions only — the server authorizes. */
  claims: AccessTokenClaims | null

  /**
   * True when the session ended because the server rejected it, as opposed to the
   * employee signing out. Drives the single "session expired" notice on the login page.
   *
   * Deliberately NOT persisted: a reload should not resurrect an old notice.
   */
  sessionExpired: boolean

  setSession: (session: SessionPair) => void
  clearSession: () => void
  markSessionExpired: () => void
  /** Reads the flag and clears it, so the notice is shown exactly once. */
  consumeSessionExpired: () => boolean
}

const emptySession = {
  accessToken: null,
  refreshToken: null,
  expiresIn: null,
  refreshExpiresIn: null,
  claims: null,
} as const

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      ...emptySession,
      sessionExpired: false,

      setSession: (session) =>
        set({
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          expiresIn: session.expiresIn,
          refreshExpiresIn: session.refreshExpiresIn,
          claims: decodeAccessToken(session.accessToken),
          // A fresh session supersedes any pending expiry notice.
          sessionExpired: false,
        }),

      clearSession: () => set({ ...emptySession }),

      markSessionExpired: () => set({ sessionExpired: true }),

      consumeSessionExpired: () => {
        const wasExpired = get().sessionExpired
        if (wasExpired) set({ sessionExpired: false })
        return wasExpired
      },
    }),
    {
      name: 'kanz-employee-session',
      /**
       * Persist the minimum: the session itself, never the actions and never the
       * transient `sessionExpired` flag.
       */
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        expiresIn: state.expiresIn,
        refreshExpiresIn: state.refreshExpiresIn,
        claims: state.claims,
      }),
    },
  ),
)

/**
 * Is there a usable session right now?
 *
 * Requires decodable claims as well as a token: a token this app cannot read is a
 * token it cannot gate on, and treating it as a session would mean rendering the
 * employee interface to an account whose role is unknown.
 */
export function selectIsAuthenticated(state: SessionState): boolean {
  return Boolean(state.accessToken && state.claims)
}

/** Does the current session belong to an Employee? */
export function selectIsEmployee(state: SessionState): boolean {
  return hasEmployeeRole(state.claims)
}

/** The employee profile id from the token, when the account has one. */
export function selectEmployeeId(state: SessionState): string | null {
  return state.claims?.employeeId ?? null
}

/** Permission check for rendering decisions only; the server enforces the real one. */
export function selectHasPermission(permission: string) {
  return (state: SessionState): boolean => state.claims?.permissions.includes(permission) ?? false
}

/**
 * Keep every open tab on the same session.
 *
 * Each tab holds its own copy of the store in memory; only `localStorage` is shared.
 * Without this, one tab refreshing rotates the refresh token while another tab still
 * holds the old one. That tab's next refresh would replay a dead token, the server
 * would answer REFRESH_TOKEN_REUSE and revoke EVERY session the employee has. The same
 * goes for signing out: the other tabs must see it, not keep working on a dead session.
 *
 * `storage` fires only in the tabs that did NOT make the change, so there is no loop.
 */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'kanz-employee-session') void useSessionStore.persist.rehydrate()
  })
}
