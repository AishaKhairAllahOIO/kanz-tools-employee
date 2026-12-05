import { Suspense, useEffect } from 'react'
import { Outlet, ScrollRestoration } from 'react-router-dom'

import { LoadingScreen } from '@/shared/components/LoadingScreen'
import { selectIsAuthenticated, useSessionStore } from '@/shared/stores/sessionStore'

import { preloadSignedInPages } from '../lib/preloadSignedInPages'

/**
 * Root layout — EMP-0.
 *
 * Holds the Suspense boundary for lazily loaded pages. It is intentionally bare:
 * the application shell (navigation, top bar) is designed and built once there are
 * real destinations to navigate between, and once design answers D1-D5.
 */
export function RootLayout() {
  const isAuthenticated = useSessionStore(selectIsAuthenticated)

  // Once signed in, fetch the other screens' code in idle time (see the helper).
  useEffect(() => (isAuthenticated ? preloadSignedInPages() : undefined), [isAuthenticated])

  return (
    <div className="min-h-dvh">
      <main id="main-content">
        <Suspense fallback={<LoadingScreen />}>
          <Outlet />
        </Suspense>
      </main>
      {/* Back returns to the same scroll position, e.g. the card that was opened. */}
      <ScrollRestoration />
    </div>
  )
}
