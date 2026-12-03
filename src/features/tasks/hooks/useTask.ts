import { useQuery } from '@tanstack/react-query'

import { queryKeys } from '@/shared/api/queryKeys'

import { tasksApi } from '../api'
import type { DeliveryTaskDetail } from '../types'

/**
 * One task, with its delivery address snapshot.
 *
 * A 404 here means either "no such task" or "not assigned to you" — the server's
 * query filters by assignee, so the two are deliberately indistinguishable and the
 * screen must not claim to know which.
 */
export function useTask(taskId: string) {
  return useQuery<DeliveryTaskDetail>({
    queryKey: queryKeys.tasks.detail(taskId),
    queryFn: () => tasksApi.getTask(taskId),
    // A task's status changes through this app's own mutations, which invalidate it.
    staleTime: 30_000,
  })
}
