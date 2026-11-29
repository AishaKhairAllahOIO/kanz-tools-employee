/**
 * Typed frontend route paths — EMP-0.
 *
 * These are *frontend* routes only. They are not API endpoints and imply nothing
 * about the backend contract.
 *
 * Rule: never hard-code a route string in a component. Import from here.
 *
 * The route plan is section 9 of docs/EMPLOYER-FRONTEND-ARCHITECTURE.md. Each path
 * below is mounted by its owning feature in a later spec:
 *   login   -> EMP-1   orders / orderDetails -> EMP-2, EMP-3   profile -> EMP-5
 * Until then the path constant exists but no route resolves to it.
 */
export const paths = {
  root: '/',
  login: '/login',
  orders: '/orders',
  orderDetails: (orderId: string) => `/orders/${orderId}`,
  profile: '/profile',
} as const

/** Route pattern strings for route definitions (not for navigation). */
export const routePatterns = {
  orderDetails: '/orders/:orderId',
} as const
