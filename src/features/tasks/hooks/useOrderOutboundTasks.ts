import { useEffect, useMemo } from 'react'

import { deriveGroupStatus } from '../lib/groupTasks'
import type { DeliveryTask, TaskStatus } from '../types'

import { useTasks } from './useTasks'

/**
 * Every outbound task of ONE order.
 *
 * `dispatch` and `handover` act on a whole order, but the API has no "tasks of this
 * order" endpoint — `GET /delivery/tasks` only filters by type and status. So this
 * reads the employee's outbound tasks and keeps the rows for `orderId`.
 *
 * It keeps fetching pages until the cursor runs out, and reports `isPending` until it
 * has. That is deliberate: the first page may hold only some of an order's items, and
 * deciding "all items are inspected" from a partial set would unlock dispatch too
 * early. An employee's open outbound work is small, so the extra requests are cheap.
 *
 * It shares the list's query key, so opening the order from the task list costs
 * nothing when that tab is already loaded.
 */
export interface OrderOutboundTasks {
  tasks: DeliveryTask[]
  /** The least-advanced status among the order's live tasks; null when there are none. */
  status: TaskStatus | null
  isPending: boolean
  isError: boolean
  error: unknown
  refetch: () => void
}

export function useOrderOutboundTasks(orderId: string): OrderOutboundTasks {
  const query = useTasks({ taskType: 'DELIVERY_TO_CLIENT' })
  const { hasNextPage, isFetchingNextPage, isError, fetchNextPage, refetch } = query

  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && !isError) void fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, isError, fetchNextPage])

  const tasks = useMemo(
    () => (query.data ?? []).filter((task) => task.orderId === orderId),
    [query.data, orderId],
  )

  return {
    tasks,
    status: tasks.length > 0 ? deriveGroupStatus(tasks) : null,
    isPending: query.isPending || (hasNextPage && !isError),
    isError,
    error: query.error,
    refetch: () => {
      void refetch()
    },
  }
}
