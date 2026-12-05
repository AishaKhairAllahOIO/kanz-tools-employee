/**
 * Public API of the "visits" feature — a technician's visit screen.
 *
 * Everything another layer may use is exported here. Deep imports into this
 * feature's internals are blocked by ESLint (see eslint.config.js).
 */

export { preloadVisitPage, visitRoutes } from './routes'
