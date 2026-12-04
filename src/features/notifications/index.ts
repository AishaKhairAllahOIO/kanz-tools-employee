/**
 * Public API of the "notifications" feature.
 *
 * Everything another layer may use is exported here. Deep imports into this
 * feature's internals are blocked by ESLint (see eslint.config.js).
 */

export { NotificationsButton } from './components/NotificationsButton'
export { disablePush } from './lib/push'
export { useNotifications } from './hooks/useNotifications'
export type { AppNotification, NotificationsPage } from './types'
