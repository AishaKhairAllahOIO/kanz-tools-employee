import {
  CONDITION_GRADE_HINTS,
  CONDITION_GRADE_LABELS,
} from '../lib/inspectionLabels'
import { CONDITION_GRADES } from '../types'
import type { ConditionGrade } from '../types'

/**
 * The condition grade, as a radio group of stacked cards.
 *
 * A native `<select>` would be smaller, but this choice drives the rest of the form —
 * picking "سليمة" removes the findings lists, picking "تالفة" makes one required —
 * so the options are shown with their consequences rather than hidden behind a tap.
 *
 * Real radio inputs, visually hidden rather than replaced: arrow-key navigation,
 * form association and screen-reader semantics all come for free, and the visible
 * card is driven by `peer-checked`.
 *
 * One column on a phone; two from the `sm` breakpoint, where the row has the width.
 */
interface ConditionGradePickerProps {
  value: ConditionGrade
  onChange: (grade: ConditionGrade) => void
  name: string
  disabled?: boolean
  error?: string
  describedBy?: string
}

export function ConditionGradePicker({
  value,
  onChange,
  name,
  disabled = false,
  error,
  describedBy,
}: ConditionGradePickerProps) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-2 text-sm font-medium text-muted">درجة الحالة</legend>

      <div
        className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        role="radiogroup"
        aria-describedby={describedBy}
      >
        {CONDITION_GRADES.map((grade) => (
          <label key={grade} className="relative flex cursor-pointer">
            <input
              type="radio"
              name={name}
              value={grade}
              checked={value === grade}
              onChange={() => onChange(grade)}
              aria-invalid={error ? true : undefined}
              className="peer sr-only"
            />

            <span
              className={[
                'flex min-h-11 w-full flex-col justify-center gap-0.5 rounded-lg border bg-white px-3 py-2.5',
                'transition-colors',
                'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary',
                'peer-checked:border-primary peer-checked:bg-primary-soft',
                error ? 'border-error' : 'border-border',
              ].join(' ')}
            >
              <span className="text-sm font-semibold text-secondary">
                {CONDITION_GRADE_LABELS[grade]}
              </span>
              <span className="text-xs text-muted">{CONDITION_GRADE_HINTS[grade]}</span>
            </span>
          </label>
        ))}
      </div>

      {error ? (
        <p id={describedBy} className="mt-2 text-sm text-error">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
