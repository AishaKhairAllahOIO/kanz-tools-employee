/**
 * Public API of the "account" feature.
 *
 * Everything another layer may use is exported here. Deep imports into this
 * feature's internals are blocked by ESLint (see eslint.config.js).
 */

export { useAccount, useUpdateAccount } from './hooks/useAccount'
export { AccountMenu } from './components/AccountMenu'
export { HeaderActions } from './components/HeaderActions'
export type { UpdateProfileRequest } from './types'
