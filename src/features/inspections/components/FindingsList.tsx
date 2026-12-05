import { Button } from '@/shared/components/Button'

import { INSPECTION_LIMITS } from '../types'

/**
 * A repeatable list of short text entries — the damage findings, or the missing
 * components.
 *
 * One entry per row, each removable. The list starts empty and the employee adds
 * rows: a blank row left behind would fail the server's "no empty entry" rule, so
 * the form never creates one for them.
 *
 * Each row is its own input rather than one textarea split on newlines, because the
 * API stores an array and the 500-character limit applies per entry — splitting a
 * blob would hide which line was too long.
 */
interface FindingsListProps {
  legend: string
  hint?: string
  fields: Array<{ id: string }>
  /** `register`'s props for one row, by index. */
  registerRow: (index: number) => Record<string, unknown>
  onAdd: () => void
  onRemove: (index: number) => void
  addLabel: string
  placeholder: string
  disabled?: boolean
  /**
   * One message per row, aligned with `fields` by index; `undefined` where the row
   * is valid. Plain strings rather than React Hook Form's nested error type, so
   * this component stays independent of the form library.
   */
  rowErrors?: Array<string | undefined>
  /** A message about the list as a whole, e.g. "a damage entry is required". */
  listError?: string
}

export function FindingsList({
  legend,
  hint,
  fields,
  registerRow,
  onAdd,
  onRemove,
  addLabel,
  placeholder,
  disabled = false,
  rowErrors,
  listError,
}: FindingsListProps) {
  const atLimit = fields.length >= INSPECTION_LIMITS.maxFindings

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="text-sm font-medium text-muted">{legend}</legend>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}

      {fields.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-2">
          {fields.map((field, index) => {
            const rowError = rowErrors?.[index]

            return (
              <li key={field.id} className="flex flex-col gap-1">
                <div className="flex items-start gap-2">
                  <input
                    {...registerRow(index)}
                    type="text"
                    placeholder={placeholder}
                    maxLength={INSPECTION_LIMITS.maxFindingLength}
                    aria-label={`${legend} — ${index + 1}`}
                    aria-invalid={rowError ? true : undefined}
                    className={[
                      'min-h-11 min-w-0 flex-1 rounded-lg border bg-card px-3 text-base text-secondary',
                      'placeholder:text-faint',
                      'transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                      rowError ? 'border-error' : 'border-border-strong focus:border-primary',
                    ].join(' ')}
                  />

                  <button
                    type="button"
                    onClick={() => onRemove(index)}
                    aria-label={`حذف ${legend} — ${index + 1}`}
                    className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-error/5 hover:text-error"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      className="size-5"
                    >
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {rowError ? <p className="text-sm text-error">{rowError}</p> : null}
              </li>
            )
          })}
        </ul>
      ) : null}

      {listError ? <p className="mt-2 text-sm text-error">{listError}</p> : null}

      <Button
        variant="secondary"
        onClick={onAdd}
        disabled={disabled || atLimit}
        fullWidth={false}
        className="mt-2"
      >
        {atLimit ? `بلغت الحد الأقصى (${INSPECTION_LIMITS.maxFindings})` : addLabel}
      </Button>
    </fieldset>
  )
}
