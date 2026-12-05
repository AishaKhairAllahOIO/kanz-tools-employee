import { TASK_TYPE_LABELS } from '../lib/taskLabels'
import type { TaskType } from '../types'

/**
 * The all / outbound / returns segmented control.
 *
 * Implemented as a tab list with `aria-selected`, because the choice filters one list
 * in place rather than navigating anywhere. The value lives in the URL (see
 * TasksPage), so a filtered list can be reloaded or shared and comes back the same.
 *
 * No counts on the tabs. The type filter is a server query over a paginated list, so
 * the page only ever knows the size of what it has loaded: picking a type fetches a
 * fresh page of that type alone and returns more of it than the mixed page held, and
 * the number on the tab would climb the moment it was tapped. A number that changes
 * when you look at it is worse than no number. Real totals need a summary endpoint on
 * the API; until then the list itself is the answer to "how many".
 */
interface TaskTypeTabsProps {
  value: TaskType | 'ALL'
  onChange: (value: TaskType | 'ALL') => void
  disabled?: boolean
}

const TABS: Array<{ value: TaskType | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'الكل' },
  { value: 'DELIVERY_TO_CLIENT', label: TASK_TYPE_LABELS.DELIVERY_TO_CLIENT },
  { value: 'RETURN_PICKUP', label: TASK_TYPE_LABELS.RETURN_PICKUP },
]

export function TaskTypeTabs({ value, onChange, disabled = false }: TaskTypeTabsProps) {
  const activeIndex = Math.max(0, TABS.findIndex((tab) => tab.value === value))

  return (
    <div
      role="tablist"
      aria-label="نوع المهمة"
      className="relative isolate grid w-full grid-cols-3 rounded-xl bg-surface-soft p-1 lg:w-[22rem] lg:shrink-0"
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

        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isSelected}
            disabled={disabled}
            onClick={() => onChange(tab.value)}
            className={[
              'relative z-10 flex min-h-10 min-w-0 items-center justify-center rounded-lg px-1 text-center',
              'text-xs leading-4 font-semibold transition-colors duration-300',
              'sm:px-3 sm:text-sm sm:whitespace-nowrap',
              'disabled:cursor-not-allowed disabled:opacity-60',
              isSelected ? 'text-white' : 'text-secondary hover:text-primary',
            ].join(' ')}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
