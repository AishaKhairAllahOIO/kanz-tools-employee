import { useMutation } from '@tanstack/react-query'

import { resetSessionExpiryLatch } from '@/shared/api/authBridge'
import { decodeAccessToken, hasEmployeeRole } from '@/shared/lib/accessToken'
import { useSessionStore } from '@/shared/stores/sessionStore'
import type { SessionPair } from '@/shared/types/api'

import { authApi } from '../api'
import { EmployeeRoleError } from '../errors'
import type { LoginRequest } from '../types'

/**
 * Sign in an Employee.
 *
 * `POST /auth/login` is shared by the entire platform and carries no role restriction,
 * so a valid CLIENT or ADMIN authenticates successfully here. The role check below is
 * what keeps them out of the Employee app.
 *
 * The roles are not in the response body — login returns only a `SessionPair` — so
 * they are read from the access token's claims. That is a rendering decision only:
 * every endpoint is guarded server-side, so a forged token buys a forged menu.
 *
 * Order is deliberate: validate the role BEFORE anything is written to the session
 * store, so a non-Employee never holds an Employee session even momentarily.
 */
export function useLogin() {
  const setSession = useSessionStore((state) => state.setSession)
  const clearSession = useSessionStore((state) => state.clearSession)

  return useMutation<SessionPair, unknown, LoginRequest>({
    mutationFn: async (payload) => {
      const session = await authApi.login(payload)

      // An undecodable token is treated exactly like a missing role: this app cannot
      // prove the account is an Employee, and absence of proof is not proof.
      const claims = decodeAccessToken(session.accessToken)

      if (!hasEmployeeRole(claims)) {
        // Nothing was stored, but clear defensively in case a stale session survived.
        clearSession()
        throw new EmployeeRoleError()
      }

      return session
    },
    onSuccess: (session) => {
      setSession(session)
      // A new sign-in re-arms the expired-session latch for the next session.
      resetSessionExpiryLatch()
    },
  })
}
