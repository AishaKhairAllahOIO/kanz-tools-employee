import { STATUS_FILTERS, STATUS_FILTER_LABELS } from '../lib/statusFilter'
import type { StatusFilter } from '../lib/statusFilter'

/**
 * The status chips under the type tabs.
 *
 * Deliberately lighter than the type tabs (outlined chips, not a filled segmented
 * control) so the two rows read as primary and secondary filters. The row scrolls
 * sideways instead of wrapping if a narrow screen cannot fit all four.
 */
interface TaskStatusFilterProps {
  value: StatusFilter
  onChange: (value: StatusFilter) => void
  disabled?: boolean
}

export function TaskStatusFilter({ value, onChange, disabled = false }: TaskStatusFilterProps) {
  return (
    <div role="group" aria-label="حالة المهمة" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {STATUS_FILTERS.map((filter) => {
        const isSelected = filter === value

        return (
          <button
            key={filter}
            type="button"
            aria-pressed={isSelected}
            disabled={disabled}
            onClick={() => onChange(filter)}
            className={[
              'min-h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors',
              'disabled:cursor-not-allowed disabled:opacity-60',
              isSelected
                ? 'border-primary bg-primary-soft text-secondary'
                : 'border-border bg-white text-muted hover:border-primary/50 hover:text-secondary',
            ].join(' ')}
          >
            {STATUS_FILTER_LABELS[filter]}
          </button>
        )
      })}
    </div>
  )
}
