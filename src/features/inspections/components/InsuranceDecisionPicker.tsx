import { INSURANCE_DECISION_HINTS, INSURANCE_DECISION_LABELS } from '../lib/inspectionLabels'
import type { InsuranceDecision } from '../types'

/**
 * The insurance decision a RETURN inspection must carry, as two stacked cards.
 *
 * Same pattern as the grade picker — real radio inputs, visually hidden — and for the
 * same reason: the choice has a consequence the employee should read before picking
 * it, because the settlement that follows is computed from it and cannot be redone.
 *
 * There is no default. A pre-selected decision would let a rushed employee submit a
 * refund they never actually decided on.
 */
interface InsuranceDecisionPickerProps {
  value: InsuranceDecision | null
  onChange: (decision: InsuranceDecision) => void
  name: string
  disabled?: boolean
  error?: string
}

const OPTIONS = ['GOOD', 'NOT_GOOD'] as const

export function InsuranceDecisionPicker({
  value,
  onChange,
  name,
  disabled = false,
  error,
}: InsuranceDecisionPickerProps) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-2 text-sm font-medium text-muted">قرار التأمين</legend>

      <div className="grid gap-2 sm:grid-cols-2">
        {OPTIONS.map((option) => (
          <label key={option} className="block">
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="peer sr-only"
            />
            <span
              className={[
                'flex min-h-11 cursor-pointer flex-col gap-0.5 rounded-lg border bg-white p-3',
                'transition-colors peer-checked:border-primary peer-checked:bg-primary-soft',
                'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary',
                'peer-disabled:cursor-not-allowed peer-disabled:opacity-60',
                error ? 'border-error' : 'border-border',
              ].join(' ')}
            >
              <span className="text-sm font-semibold text-secondary">
                {INSURANCE_DECISION_LABELS[option]}
              </span>
              <span className="text-xs text-muted">{INSURANCE_DECISION_HINTS[option]}</span>
            </span>
          </label>
        ))}
      </div>

      {error ? <p className="mt-1.5 text-sm text-error">{error}</p> : null}
    </fieldset>
  )
}
