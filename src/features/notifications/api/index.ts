import { USE_MOCK } from '@/shared/config/env'

import * as notificationsApiMock from '../mock/api.mock'
import * as notificationsApiReal from './notificationsApi'

/**
 * The notifications API the rest of the feature talks to.
 *
 * `typeof notificationsApiReal` makes the mock prove it has exactly the same
 * signatures, so the two cannot drift.
 */
export const notificationsApi: typeof notificationsApiReal = USE_MOCK
  ? notificationsApiMock
  : notificationsApiReal
