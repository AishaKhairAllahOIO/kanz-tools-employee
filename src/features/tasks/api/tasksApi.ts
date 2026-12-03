import { apiClient } from '@/shared/api/client'
import type { CursorPage, SuccessEnvelope } from '@/shared/types/api'

import type { DeliveryTask, DeliveryTaskDetail, ListTasksParams } from '../types'

/**
 * Delivery-task endpoint functions — the real implementation.
 *
 * Both endpoints are scoped to the signed-in employee server-side: the controller
 * passes `user.sub` into the service, which filters on an ACTIVE employee profile.
 * So there is no employee id to send, and no way to read another employee's work.
 *
 * Nothing imports this file directly except `api/index.ts`.
 */

const TASK_PATHS = {
  list: '/delivery/tasks',
  detail: (taskId: string) => `/delivery/tasks/${taskId}`,
} as const

/**
 * `GET /delivery/tasks`.
 *
 * Cursor-paginated, newest first. Undefined filters are omitted rather than sent as
 * empty strings: the DTO validates with `@IsIn`, and `taskType=''` is a 400.
 *
 * 403 EMPLOYEE_PROFILE_REQUIRED means the account has the role but no active
 * employee profile — an administrator has to fix that, so it is not retryable.
 */
export async function listTasks(params: ListTasksParams = {}): Promise<CursorPage<DeliveryTask>> {
  const { data } = await apiClient.get<SuccessEnvelope<CursorPage<DeliveryTask>>>(TASK_PATHS.list, {
    params: {
      ...(params.taskType ? { taskType: params.taskType } : {}),
      ...(params.status ? { status: params.status } : {}),
      ...(params.cursor ? { cursor: params.cursor } : {}),
      ...(params.pageSize ? { pageSize: params.pageSize } : {}),
    },
  })
  return data.data
}

/**
 * `GET /delivery/tasks/{taskId}`.
 *
 * Adds the delivery address snapshot. 404 covers both "no such task" and "not yours":
 * the query filters by assignee, so the two are indistinguishable by design.
 */
export async function getTask(taskId: string): Promise<DeliveryTaskDetail> {
  const { data } = await apiClient.get<SuccessEnvelope<DeliveryTaskDetail>>(
    TASK_PATHS.detail(taskId),
  )
  return data.data
}
