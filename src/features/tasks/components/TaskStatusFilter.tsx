import { STATUS_FILTERS, STATUS_FILTER_LABELS } from '../lib/statusFilter'
import type { StatusFilter } from '../lib/statusFilter'

/**
 * The status chips, the secondary filter next to the type control.
 *
 * Navy when selected, not orange, so they never compete with the type control: orange
 * is the primary filter, navy the secondary one. Labelled "كل الحالات" rather than a
 * second "الكل", so the two "all" options are told apart. The row scrolls sideways
 * instead of wrapping if a narrow screen cannot fit all four.
 */
interface TaskStatusFilterProps {
  value: StatusFilter
  onChange: (value: StatusFilter) => void
  disabled?: boolean
}

/** Colour cue per bucket, matching the status badges on the cards. */
const DOT: Record<StatusFilter, string | null> = {
  ALL: null,
  OPEN: 'bg-primary',
  COMPLETED: 'bg-success',
  CANCELLED: 'bg-error',
}

export function TaskStatusFilter({ value, onChange, disabled = false }: TaskStatusFilterProps) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="shrink-0 text-xs font-semibold text-muted">الحالة</span>

      <div role="group" aria-label="حالة المهمة" className="flex gap-1.5 overflow-x-auto p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {STATUS_FILTERS.map((filter) => {
          const isSelected = filter === value
          const dot = DOT[filter]

          return (
            <button
              key={filter}
              type="button"
              aria-pressed={isSelected}
              disabled={disabled}
              onClick={() => onChange(filter)}
              className={[
                'inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors duration-200',
                'disabled:cursor-not-allowed disabled:opacity-60',
                isSelected
                  ? 'border-secondary bg-secondary text-white'
                  : 'border-border bg-white text-secondary/80 hover:border-secondary/40 hover:text-secondary',
              ].join(' ')}
            >
              {dot ? <span aria-hidden="true" className={`size-2 rounded-full ${dot}`} /> : null}
              {STATUS_FILTER_LABELS[filter]}
            </button>
          )
        })}
      </div>
    </div>
  )
}
