import type { RouteObject } from 'react-router-dom'

/**
 * Routes owned by the "auth" feature — employee authentication (login, guards, session).
 *
 * Empty by design at EMP-0. This feature has no pages yet, and none will be invented:
 * the API contract is TBD — API contract not available yet.
 *
 * TODO(EMP-1): add the lazy page objects and their RouteObject entries here.
 * The "app" layer mounts this array; it never defines these routes itself.
 */
export const authRoutes: RouteObject[] = []
