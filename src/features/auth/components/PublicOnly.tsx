import { Navigate, Outlet } from 'react-router-dom'

import { paths } from '@/shared/config/paths'
import { selectIsAuthenticated, useSessionStore } from '@/shared/stores/sessionStore'

/**
 * Keeps a signed-in employee off the auth pages — EMP-1.
 *
 * Used as a layout route around login, forgot-password, verify-otp and reset-password.
 *
 * It always sends them to the app root rather than honouring `?redirect=`: that
 * parameter exists so a *guest* can be returned to where they were headed, and reusing
 * it here would let a crafted link bounce an already-signed-in user around the app.
 */
export function PublicOnly() {
  const isAuthenticated = useSessionStore(selectIsAuthenticated)

  if (isAuthenticated) {
    return <Navigate to={paths.root} replace />
  }

  return <Outlet />
}
