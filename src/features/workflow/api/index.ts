import { USE_MOCK } from '@/shared/config/env'

import * as workflowApiMock from '../mock/api.mock'
import * as workflowApiReal from './workflowApi'

/**
 * The workflow feature's API entry point.
 *
 * Hooks import from here and never from `workflowApi.ts` or the mock. Typing the
 * constant as the real module makes TypeScript prove the mock is a drop-in.
 */
export const workflowApi: typeof workflowApiReal = USE_MOCK ? workflowApiMock : workflowApiReal
