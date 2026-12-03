import { useInfiniteQuery } from '@tanstack/react-query'

import { queryKeys } from '@/shared/api/queryKeys'
import type { CursorPage } from '@/shared/types/api'

import { tasksApi } from '../api'
import type { DeliveryTask, TaskStatus, TaskType } from '../types'

/**
 * The signed-in employee's task list.
 *
 * `useInfiniteQuery` rather than `useQuery`: the endpoint is keyset-paginated and
 * returns an opaque `nextCursor`, so pages are fetched in sequence and appended.
 *
 * The cursor is passed straight back to the server. It is never built, parsed or
 * edited here — the server validates its shape and answers 400 INVALID_CURSOR.
 */
export interface TaskFilters {
  taskType?: TaskType
  status?: TaskStatus
}

export function useTasks(filters: TaskFilters = {}) {
  return useInfiniteQuery<CursorPage<DeliveryTask>, unknown, DeliveryTask[], readonly unknown[], string | undefined>({
    queryKey: queryKeys.tasks.list(filters),
    queryFn: ({ pageParam }) => tasksApi.listTasks({ ...filters, cursor: pageParam }),
    initialPageParam: undefined,
    // `null` means the last page; returning undefined stops the fetching.
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    // Flatten here so screens receive a plain array and never touch `pages`.
    select: (data) => data.pages.flatMap((page) => page.items),
  })
}
