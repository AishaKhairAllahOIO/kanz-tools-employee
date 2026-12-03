import { USE_MOCK } from '@/shared/config/env'

import * as tasksApiMock from '../mock/api.mock'
import * as tasksApiReal from './tasksApi'

/**
 * The tasks feature's API entry point.
 *
 * Hooks import from here and never from `tasksApi.ts` or the mock. Typing the
 * constant as the real module makes TypeScript prove the mock is a drop-in.
 */
export const tasksApi: typeof tasksApiReal = USE_MOCK ? tasksApiMock : tasksApiReal
