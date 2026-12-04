import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import { disablePush } from '@/features/notifications'
import { resetSessionExpiryLatch } from '@/shared/api/authBridge'
import { paths } from '@/shared/config/paths'
import { useSessionStore } from '@/shared/stores/sessionStore'

import { authApi } from '../api'

/**
 * Sign out.
 *
 * The server call revokes the refresh token family, which matters. But signing out
 * must never depend on it: an employee in the field with no signal still gets to
 * leave the app.
 *
 * So the local teardown runs in `onSettled` — success and failure alike:
 *   clear the session -> clear the React Query cache -> navigate to login.
 *
 * The request carries `skipAuthRefresh` (set in `authApi.logout`). If the access
 * token has already expired we must NOT refresh first: rotation would invalidate the
 * very refresh token we are sending in the body.
 *
 * Nothing here logs a token.
 */
export function useLogout() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const clearSession = useSessionStore((state) => state.clearSession)

  return useMutation<unknown, unknown, void>({
    mutationFn: async () => {
      const { refreshToken } = useSessionStore.getState()

      // No token to revoke (already cleared elsewhere): skip the call, still sign out.
      if (!refreshToken) return null

      // Stop push for this device while the access token still works; never blocks.
      await disablePush()

      return authApi.logout({ refreshToken })
    },
    onSettled: () => {
      clearSession()
      queryClient.clear()
      // This is a deliberate sign-out, not an expiry: no "session expired" notice.
      resetSessionExpiryLatch()
      void navigate(paths.login, { replace: true })
    },
  })
}
