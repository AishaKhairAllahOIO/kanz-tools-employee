import * as notificationsApiMock from '../mock/api.mock'
import * as notificationsApiReal from './notificationsApi'

/**
 * The notifications API the rest of the feature talks to.
 *
 * `typeof notificationsApiReal` makes the mock prove it has exactly the same
 * signatures, so the two cannot drift.
 *
 * The mock is chosen with `import.meta.env.VITE_USE_MOCK` right here, not with
 * `USE_MOCK` from `shared/config/env`. A constant imported from another module is not
 * folded away before the bundler decides what to keep, so the mock — fake people and
 * all — would ship in the production bundle. Read in this file, the build replaces it
 * with a literal and the mock module drops out entirely.
 */
export const notificationsApi: typeof notificationsApiReal =
  import.meta.env.VITE_USE_MOCK === 'true' ? notificationsApiMock : notificationsApiReal
