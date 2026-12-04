import { STATUS_FILTERS, STATUS_FILTER_LABELS } from '../lib/statusFilter'
import type { StatusFilter } from '../lib/statusFilter'

/**
 * The status filter, the secondary control next to the type tabs.
 *
 * A native `<select>`: four choices that are not worth a row of chips, and the
 * platform's own picker is the best one on a phone. Labelled "كل الحالات" for its first
 * option rather than a second "الكل", so it is never confused with the type tabs.
 */
interface TaskStatusFilterProps {
  value: StatusFilter
  onChange: (value: StatusFilter) => void
  disabled?: boolean
}

export function TaskStatusFilter({ value, onChange, disabled = false }: TaskStatusFilterProps) {
  return (
    <label className="relative flex w-full items-center lg:w-52">
      <span className="sr-only">حالة المهمة</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as StatusFilter)}
        className="min-h-10 w-full cursor-pointer appearance-none rounded-xl border border-border bg-card ps-3 pe-9 text-sm font-medium text-secondary transition-colors hover:border-secondary/40 focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-60"
      >
        {STATUS_FILTERS.map((filter) => (
          <option key={filter} value={filter}>
            {STATUS_FILTER_LABELS[filter]}
          </option>
        ))}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute end-3 size-4 text-muted"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </label>
  )
}
