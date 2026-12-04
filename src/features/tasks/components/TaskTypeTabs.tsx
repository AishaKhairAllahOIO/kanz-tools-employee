import { TASK_TYPE_LABELS } from '../lib/taskLabels'
import type { TaskType } from '../types'

/**
 * The all / outbound / returns segmented control.
 *
 * Implemented as a tab list with `aria-selected`, because the choice filters one list
 * in place rather than navigating anywhere. The value lives in the URL (see
 * TasksPage), so a filtered list can be reloaded or shared and comes back the same.
 *
 * `counts` are optional and only shown for the tabs that have one: the type filter is
 * a server query, so the page only knows the sizes of what it has loaded. `hasMore`
 * adds a "+" because another page may still add to a count.
 */
export type TaskTypeCounts = Partial<Record<TaskType | 'ALL', number>>

interface TaskTypeTabsProps {
  value: TaskType | 'ALL'
  onChange: (value: TaskType | 'ALL') => void
  counts?: TaskTypeCounts
  hasMore?: boolean
  disabled?: boolean
}

const TABS: Array<{ value: TaskType | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'الكل' },
  { value: 'DELIVERY_TO_CLIENT', label: TASK_TYPE_LABELS.DELIVERY_TO_CLIENT },
  { value: 'RETURN_PICKUP', label: TASK_TYPE_LABELS.RETURN_PICKUP },
]

export function TaskTypeTabs({
  value,
  onChange,
  counts = {},
  hasMore = false,
  disabled = false,
}: TaskTypeTabsProps) {
  const activeIndex = Math.max(0, TABS.findIndex((tab) => tab.value === value))

  return (
    <div
      role="tablist"
      aria-label="نوع المهمة"
      className="relative isolate grid w-full grid-cols-3 rounded-xl bg-surface p-1 lg:w-[24rem] lg:shrink-0"
    >
      {/*
        One orange pill that slides under the selected tab instead of three that
        blink on and off. `--dir` flips the slide for RTL, where the first tab is on
        the right.
      */}
      <span
        aria-hidden="true"
        className="absolute inset-y-1 start-1 w-[calc((100%-0.5rem)/3)] rounded-lg bg-primary shadow-sm shadow-primary/30 transition-transform duration-300 ease-out [--dir:1] rtl:[--dir:-1]"
        style={{ transform: `translateX(calc(var(--dir) * ${activeIndex * 100}%))` }}
      />

      {TABS.map((tab) => {
        const isSelected = tab.value === value
        const count = counts[tab.value]

        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isSelected}
            disabled={disabled}
            onClick={() => onChange(tab.value)}
            className={[
              'relative z-10 flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold whitespace-nowrap transition-colors duration-300',
              'disabled:cursor-not-allowed disabled:opacity-60',
              isSelected ? 'text-white' : 'text-secondary hover:text-primary',
            ].join(' ')}
          >
            {tab.label}
            {count !== undefined ? (
              <span
                className={[
                  'min-w-5 rounded-full px-1.5 text-center text-xs font-bold leading-5 transition-colors duration-300',
                  isSelected ? 'bg-white/25 text-white' : 'bg-white text-secondary',
                ].join(' ')}
              >
                {count}
                {hasMore ? '+' : ''}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
