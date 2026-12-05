import { useId, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { useDismissable } from '@/shared/lib/useDismissable'

import { STATUS_FILTERS, STATUS_FILTER_LABELS } from '../lib/statusFilter'
import type { StatusFilter } from '../lib/statusFilter'

/**
 * The status filter, the secondary control next to the type tabs.
 *
 * A custom dropdown rather than a native `<select>`: the native list is drawn by the
 * browser outside the page, so it can spill past a narrow screen (and past an
 * emulated phone frame). This list is part of the page, exactly as wide as the
 * control, so it always fits. Four choices, labelled "كل الحالات" first so it is never
 * confused with the type tabs' own "الكل".
 *
 * Keyboard, as a listbox: Enter/Space/arrows open it, arrows move, Home/End jump,
 * Enter/Space choose, Escape closes. Focus stays on the button and the highlighted
 * option is announced through `aria-activedescendant`.
 */
interface TaskStatusFilterProps {
  value: StatusFilter
  onChange: (value: StatusFilter) => void
  disabled?: boolean
}

export function TaskStatusFilter({ value, onChange, disabled = false }: TaskStatusFilterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [active, setActive] = useState(0)
  const close = () => setIsOpen(false)
  const containerRef = useDismissable<HTMLDivElement>(isOpen, close)
  const listId = useId()

  const open = () => {
    setActive(Math.max(0, STATUS_FILTERS.indexOf(value)))
    setIsOpen(true)
  }

  const choose = (next: StatusFilter) => {
    onChange(next)
    close()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const last = STATUS_FILTERS.length - 1

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault()
        if (!isOpen) return open()
        const step = event.key === 'ArrowDown' ? 1 : -1
        setActive((index) => Math.min(last, Math.max(0, index + step)))
        return
      }
      case 'Home':
      case 'End':
        if (!isOpen) return
        event.preventDefault()
        setActive(event.key === 'Home' ? 0 : last)
        return
      case 'Enter':
      case ' ':
        event.preventDefault()
        if (!isOpen) return open()
        choose(STATUS_FILTERS[active])
        return
      case 'Escape':
        if (isOpen) {
          event.preventDefault()
          close()
        }
        return
      case 'Tab':
        close()
        return
    }
  }

  return (
    <div ref={containerRef} className="relative w-full lg:w-52">
      <button
        type="button"
        role="combobox"
        aria-label="حالة المهمة"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-activedescendant={isOpen ? `${listId}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (isOpen ? close() : open())}
        onKeyDown={handleKeyDown}
        className="flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-border bg-card ps-3 pe-3 text-start text-sm font-medium text-secondary transition-colors hover:border-secondary/40 focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="truncate">{STATUS_FILTER_LABELS[value]}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`size-4 shrink-0 text-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {isOpen ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="حالة المهمة"
          className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-xl border border-border bg-card p-1 shadow-lg shadow-header/10"
        >
          {STATUS_FILTERS.map((filter, index) => {
            const isSelected = filter === value

            return (
              <li
                key={filter}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={isSelected}
                onClick={() => choose(filter)}
                onMouseEnter={() => setActive(index)}
                className={[
                  'flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 text-sm',
                  index === active ? 'bg-surface' : '',
                  isSelected ? 'font-semibold text-primary' : 'text-secondary',
                ].join(' ')}
              >
                <span className="truncate">{STATUS_FILTER_LABELS[filter]}</span>
                {isSelected ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-4 shrink-0"
                  >
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
