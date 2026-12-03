import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { paths } from '@/shared/config/paths'
import { buildRedirectParam } from '@/shared/lib/safeRedirect'
import { selectIsAuthenticated, selectIsEmployee, useSessionStore } from '@/shared/stores/sessionStore'

/**
 * Protects every signed-in route.
 *
 * Used as a layout route, so it guards all of its children at once.
 *
 * Two checks, not one. A session can be present and still not belong to an Employee:
 * `useLogin` rejects those at sign-in, but a session restored from `localStorage`
 * never passed through that hook, so the role is re-checked here on every load.
 *
 * There is no bootstrap request and therefore no loading state: the tokens and their
 * claims are read synchronously from the persisted store. A stale token is caught by
 * the first protected request's 401, which refreshes transparently or signs out.
 */
export function RequireAuth() {
  const isAuthenticated = useSessionStore(selectIsAuthenticated)
  const isEmployee = useSessionStore(selectIsEmployee)
  const location = useLocation()

  if (!isAuthenticated || !isEmployee) {
    const redirect = buildRedirectParam(location.pathname, location.search)
    const target = `${paths.login}?redirect=${encodeURIComponent(redirect)}`

    return <Navigate to={target} replace />
  }

  return <Outlet />
}
