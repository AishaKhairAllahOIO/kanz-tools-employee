/**
 * Public API of the "auth" feature.
 *
 * Everything another layer may use is exported here. Deep imports into this
 * feature's internals are blocked by ESLint (see eslint.config.js).
 *
 * Page modules are never re-exported: `routes.ts` exposes only the lazy wrappers, so
 * the pages stay in their own chunks.
 */

export { authRoutes } from './routes'

/** Route guards, mounted by the app layer. */
export { RequireAuth } from './components/RequireAuth'
export { PublicOnly } from './components/PublicOnly'

/**
 * The refresh implementation injected into the shared auth bridge at startup.
 * `shared` may not import `features`, so `app` performs the wiring.
 *
 * It resolves through the feature's api entry point, so a mock build refreshes
 * against the mock too. There is deliberately no refresh *hook*: refresh happens
 * only inside the single-flight interceptor.
 */
export { authApi } from './api'

/** Sign-out, used by the app shell. */
export { useLogout } from './hooks/useLogout'
