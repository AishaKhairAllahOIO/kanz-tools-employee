import { USE_MOCK } from '@/shared/config/env'

import * as inspectionsApiMock from '../mock/api.mock'
import * as inspectionsApiReal from './inspectionsApi'

/**
 * The inspections feature's API entry point.
 *
 * Hooks import from here and never from `inspectionsApi.ts` or the mock. Typing the
 * constant as the real module makes TypeScript prove the mock is a drop-in.
 */
export const inspectionsApi: typeof inspectionsApiReal = USE_MOCK
  ? inspectionsApiMock
  : inspectionsApiReal
