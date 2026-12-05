import { authApi } from '@/features/auth'
import { configureAuthBridge } from '@/shared/api/authBridge'
import { queryClient } from '@/shared/api/queryClient'
import { paths } from '@/shared/config/paths'
import { useSessionStore } from '@/shared/stores/sessionStore'

import { router } from './router/router'

/**
 * Wires the shared auth bridge to its implementations.
 *
 * This file is the seam that keeps the layer rules intact. The Axios interceptor in
 * `shared` needs two things it may not import:
 *
 *   1. `refreshSession` — lives in `features/auth` (`shared` must not import features)
 *   2. a way to navigate   — lives in `app` (that is where the router is built)
 *
 * `app` may import from both, so the injection happens here. Dependency direction
 * stays app -> features -> shared.
 *
 * The refresh comes off the feature's api entry point rather than the real module,
 * so a mock build refreshes against the mock as well.
 *
 * Called once, from `App.tsx` module scope, before the first render.
 */
export function setupAuthBridge(): void {
  // However the session ends (this tab, another tab, expiry), the cached responses
  // belonged to it. Dropping them here covers the path no handler sees: a sign-out in
  // another tab, which arrives as a storage event rather than a call.
  useSessionStore.subscribe((state, previous) => {
    if (previous.accessToken && !state.accessToken) queryClient.clear()
  })

  configureAuthBridge({
    refreshSession: (refreshToken) => authApi.refreshSession(refreshToken),

    onSessionExpired: () => {
      const { clearSession, markSessionExpired } = useSessionStore.getState()

      clearSession()
      // Drop every cached response: it belonged to a session that no longer exists.
      queryClient.clear()
      // Drives the single notice on the login page.
      markSessionExpired()

      // `router.navigate` rather than a hook: this runs outside React, from an
      // interceptor, where no component is rendering.
      void router.navigate(paths.login, { replace: true })
    },
  })
}
