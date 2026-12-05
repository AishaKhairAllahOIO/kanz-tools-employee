import * as workflowApiMock from '../mock/api.mock'
import * as workflowApiReal from './workflowApi'

/**
 * The workflow feature's API entry point.
 *
 * Hooks import from here and never from `workflowApi.ts` or the mock. Typing the
 * constant as the real module makes TypeScript prove the mock is a drop-in.
 *
 * The mock is chosen with `import.meta.env.VITE_USE_MOCK` right here, not with
 * `USE_MOCK` from `shared/config/env`. A constant imported from another module is not
 * folded away before the bundler decides what to keep, so the mock — fake people and
 * all — would ship in the production bundle. Read in this file, the build replaces it
 * with a literal and the mock module drops out entirely.
 */
export const workflowApi: typeof workflowApiReal =
  import.meta.env.VITE_USE_MOCK === 'true' ? workflowApiMock : workflowApiReal
