import { USE_MOCK } from '@/shared/config/env'

import * as accountApiMock from '../mock/api.mock'
import * as accountApiReal from './accountApi'

/**
 * The account feature's API entry point.
 *
 * Hooks import from here and never from `accountApi.ts` or the mock, so swapping the
 * implementation is one env flag. Typing the constant as the real module makes
 * TypeScript check that the mock is a genuine drop-in.
 */
export const accountApi: typeof accountApiReal = USE_MOCK ? accountApiMock : accountApiReal
