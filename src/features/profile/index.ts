/**
 * Public API of the "profile" feature.
 *
 * Everything another layer may use is exported from this file. Deep imports into
 * this feature's internals are blocked by ESLint (see eslint.config.js).
 *
 * Never re-export a page module from here — it would land in the main bundle.
 */
export { preloadProfilePage, profileRoutes } from './routes'
