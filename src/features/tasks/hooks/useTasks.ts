import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import type { InfiniteData } from '@tanstack/react-query'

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
 *
 * `keepPreviousData`: switching the type tab changes the query key. Without it the
 * list falls back to "loading" on every switch, and everything above it (the progress
 * card, the tab counts) disappears and comes back, shaking the page. With it the
 * previous list stays on screen until the new one arrives.
 */
export interface TaskFilters {
  taskType?: TaskType
  status?: TaskStatus
}

/**
 * Rows per request. The server default is 25 and the maximum 100. An employee's open
 * work is small, so one request of 50 usually holds all of it — and the order screen,
 * which must read every page before it can decide anything, then costs one round trip
 * instead of one per 25 rows. Every list shares this value: pages are refetched with
 * their stored cursors, so the size must not differ between callers of one cache entry.
 */
const TASKS_PAGE_SIZE = 50

/** Module-level so its identity is stable and React Query can skip re-running it. */
const flattenPages = (data: InfiniteData<CursorPage<DeliveryTask>, string | undefined>): DeliveryTask[] =>
  data.pages.flatMap((page) => page.items)

export function useTasks(filters: TaskFilters = {}) {
  return useInfiniteQuery<CursorPage<DeliveryTask>, unknown, DeliveryTask[], readonly unknown[], string | undefined>({
    queryKey: queryKeys.tasks.list(filters),
    queryFn: ({ pageParam }) =>
      tasksApi.listTasks({ ...filters, cursor: pageParam, pageSize: TASKS_PAGE_SIZE }),
    initialPageParam: undefined,
    placeholderData: keepPreviousData,
    // `null` means the last page; returning undefined stops the fetching.
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    // Flatten here so screens receive a plain array and never touch `pages`.
    select: flattenPages,
  })
}
