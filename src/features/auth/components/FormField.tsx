import { useId, useState } from 'react'
import type { InputHTMLAttributes, Ref } from 'react'

/**
 * A labelled text input with its error wired up.
 *
 * Keeps the accessibility contract in one place: a real `<label>`, the error linked
 * through `aria-describedby`, `aria-invalid` when it fails, and a 44 px touch target.
 *
 * Logical properties (`text-start`, `ps-*`, `end-*`) are used throughout so the
 * layout follows the document's RTL direction without per-component overrides.
 *
 * `revealable` adds the show/hide control the design places inside password fields.
 */
interface FormFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  error?: string
  hint?: string
  /** Render the eye toggle inside the field. Only meaningful for `type="password"`. */
  revealable?: boolean
  /** React Hook Form's `register()` returns a ref; pass it straight through. */
  ref?: Ref<HTMLInputElement>
}

export function FormField({
  label,
  error,
  hint,
  revealable = false,
  type = 'text',
  ref,
  ...inputProps
}: FormFieldProps) {
  const generatedId = useId()
  const inputId = `field-${generatedId}`
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`

  const [isRevealed, setIsRevealed] = useState(false)
  const canReveal = revealable && type === 'password'
  const resolvedType = canReveal && isRevealed ? 'text' : type

  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ')

  return (
    <div className="flex flex-col gap-1.5 text-start">
      <label htmlFor={inputId} className="text-sm font-medium text-muted">
        {label}
      </label>

      <div className="relative">
        <input
          {...inputProps}
          type={resolvedType}
          id={inputId}
          ref={ref}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={[
            'min-h-11 w-full rounded-lg border bg-card px-3 text-base text-secondary',
            canReveal ? 'pe-11' : '',
            'placeholder:text-faint',
            'transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
            'disabled:cursor-not-allowed disabled:bg-surface/60',
            error ? 'border-error' : 'border-border-strong focus:border-primary',
          ].join(' ')}
        />

        {canReveal ? (
          <button
            type="button"
            onClick={() => setIsRevealed((shown) => !shown)}
            disabled={inputProps.disabled}
            aria-label={isRevealed ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
            aria-pressed={isRevealed}
            className="absolute inset-y-0 end-0 flex w-11 items-center justify-center rounded-lg text-muted transition-colors hover:text-secondary disabled:cursor-not-allowed"
          >
            <EyeIcon crossed={isRevealed} />
          </button>
        ) : null}
      </div>

      {hint ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p id={errorId} className="text-sm text-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** Inline so the field carries no icon-library dependency. Decorative: the button is labelled. */
function EyeIcon({ crossed }: { crossed: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
    >
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
      {crossed ? <path d="m4 20 16-16" /> : null}
    </svg>
  )
}
