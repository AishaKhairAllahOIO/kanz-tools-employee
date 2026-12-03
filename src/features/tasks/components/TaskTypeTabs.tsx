import { TASK_TYPE_LABELS } from '../lib/taskLabels'
import type { TaskType } from '../types'

/**
 * The all / outbound / returns switch.
 *
 * Implemented as a tab list with roving `aria-selected`, because the choice filters
 * one list in place rather than navigating anywhere.
 *
 * The value lives in the URL (see TasksPage), so a filtered list can be reloaded or
 * shared and comes back the same.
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
  return (
    <div role="tablist" aria-label="نوع المهمة" className="flex gap-1 rounded-2xl bg-header/10 p-1">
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
              'min-h-10 flex-1 rounded-xl px-3 text-sm font-semibold transition-colors',
              'disabled:cursor-not-allowed disabled:opacity-60',
              isSelected
                ? 'bg-primary text-white shadow-sm shadow-primary/30'
                : 'text-header/70 hover:text-header',
            ].join(' ')}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
