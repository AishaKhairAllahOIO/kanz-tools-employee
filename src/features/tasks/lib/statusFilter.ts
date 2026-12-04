import type { TaskStatus } from '../types'

/**
 * The status filter on the work list.
 *
 * Four buckets rather than the five raw statuses: an employee thinks "what is left,
 * what is done, what was cancelled", not "pending vs assigned". `OPEN` merges the
 * three statuses that still need action.
 *
 * Applied in the browser, not sent as `?status=`: outbound tasks are grouped into one
 * card per order, and the backend filter would drop some items of an order and leave a
 * half-empty group. The type filter, which never splits an order, is the one the
 * backend does.
 */
export const STATUS_FILTERS = ['ALL', 'OPEN', 'COMPLETED', 'CANCELLED'] as const
export type StatusFilter = (typeof STATUS_FILTERS)[number]

export const STATUS_FILTER_LABELS: Record<StatusFilter, string> = {
  ALL: 'كل الحالات',
  OPEN: 'جارية',
  COMPLETED: 'مكتملة',
  CANCELLED: 'ملغاة',
}

/** Reads the `?status=` value; anything unrecognised means "all". */
export function readStatusFilter(raw: string | null): StatusFilter {
  return STATUS_FILTERS.includes(raw as StatusFilter) ? (raw as StatusFilter) : 'ALL'
}

export function matchesStatusFilter(status: TaskStatus, filter: StatusFilter): boolean {
  switch (filter) {
    case 'ALL':
      return true
    case 'OPEN':
      return status !== 'COMPLETED' && status !== 'CANCELLED'
    case 'COMPLETED':
      return status === 'COMPLETED'
    case 'CANCELLED':
      return status === 'CANCELLED'
  }
}
