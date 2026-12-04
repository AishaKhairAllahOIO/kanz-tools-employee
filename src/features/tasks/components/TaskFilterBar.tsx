import type { StatusFilter } from '../lib/statusFilter'
import type { TaskType } from '../types'

import { TaskStatusFilter } from './TaskStatusFilter'
import { TaskTypeTabs } from './TaskTypeTabs'
import type { TaskTypeCounts } from './TaskTypeTabs'

/**
 * One card holding both filters.
 *
 * Primary (type) on the start side, secondary (status) on the end side from `lg` up;
 * stacked on a phone. Layout only: it owns no state, the page keeps both values in
 * the URL and passes them down.
 */
interface TaskFilterBarProps {
  type: TaskType | 'ALL'
  status: StatusFilter
  onTypeChange: (value: TaskType | 'ALL') => void
  onStatusChange: (value: StatusFilter) => void
  counts?: TaskTypeCounts
  hasMore?: boolean
  disabled?: boolean
}

export function TaskFilterBar({
  type,
  status,
  onTypeChange,
  onStatusChange,
  counts,
  hasMore,
  disabled,
}: TaskFilterBarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
      <TaskTypeTabs
        value={type}
        onChange={onTypeChange}
        counts={counts}
        hasMore={hasMore}
        disabled={disabled}
      />
      <TaskStatusFilter value={status} onChange={onStatusChange} disabled={disabled} />
    </div>
  )
}
