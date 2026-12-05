import * as accountApiMock from '../mock/api.mock'
import * as accountApiReal from './accountApi'

/**
 * The account feature's API entry point.
 *
 * Hooks import from here and never from `accountApi.ts` or the mock, so swapping the
 * implementation is one env flag. Typing the constant as the real module makes
 * TypeScript check that the mock is a genuine drop-in.
 *
 * The mock is chosen with `import.meta.env.VITE_USE_MOCK` right here, not with
 * `USE_MOCK` from `shared/config/env`. A constant imported from another module is not
 * folded away before the bundler decides what to keep, so the mock — fake people and
 * all — would ship in the production bundle. Read in this file, the build replaces it
 * with a literal and the mock module drops out entirely.
 */
export const accountApi: typeof accountApiReal =
  import.meta.env.VITE_USE_MOCK === 'true' ? accountApiMock : accountApiReal
