import { USE_MOCK } from '@/shared/config/env'

import * as authApiMock from '../mock/api.mock'
import * as authApiReal from './authApi'

/**
 * The auth feature's API entry point.
 *
 * Everything inside the feature — hooks, and the refresh function the app injects
 * into the shared bridge — imports from here and never from `authApi.ts` or the
 * mock. Swapping the implementation is therefore a single env flag and touches no
 * other file.
 *
 * Both modules export the same names with the same signatures, so TypeScript
 * verifies the mock really is a drop-in: a drifting signature fails the build here
 * rather than at runtime in a mock build.
 */
export const authApi: typeof authApiReal = USE_MOCK ? authApiMock : authApiReal
