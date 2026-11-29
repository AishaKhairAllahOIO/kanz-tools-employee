import type { RouteObject } from 'react-router-dom'

/**
 * Routes owned by the "orders" feature — employee orders (list, details, status action).
 *
 * Empty by design at EMP-0. This feature has no pages yet, and none will be invented:
 * the API contract is TBD — API contract not available yet.
 *
 * TODO(EMP-2/EMP-3/EMP-4): add the lazy page objects and their RouteObject entries here.
 * The "app" layer mounts this array; it never defines these routes itself.
 */
export const ordersRoutes: RouteObject[] = []
