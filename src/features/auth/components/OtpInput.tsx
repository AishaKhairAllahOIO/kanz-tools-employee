import { useRef } from 'react'
import type { ClipboardEvent, KeyboardEvent } from 'react'

/**
 * The boxed one-time-code entry from the design.
 *
 * The design draws four boxes. The contract requires exactly six digits
 * (`otp` matches `^\d{6}$`), so six are rendered in the same style — four boxes
 * could not produce a code the server would accept.
 *
 * Behaviour expected of this control on a phone: typing advances, Backspace on an
 * empty box steps back, arrow keys move, and pasting a whole code fills every box.
 * The group is `dir="ltr"` because a numeric code reads left to right inside an
 * Arabic document.
 *
 * Controlled: the whole code is one string. Wire it with React Hook Form's
 * `Controller` so validation and error display stay identical to every other field.
 */
interface OtpInputProps {
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  length?: number
  disabled?: boolean
  invalid?: boolean
  /** Ids of the error and hint paragraphs, for `aria-describedby`. */
  describedBy?: string
  /** Names the group for assistive technology. */
  label: string
}

const DIGITS_ONLY = /\D/g

export function OtpInput({
  value,
  onChange,
  onBlur,
  length = 6,
  disabled = false,
  invalid = false,
  describedBy,
  label,
}: OtpInputProps) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])

  const focusBox = (index: number) => {
    inputsRef.current[Math.min(Math.max(index, 0), length - 1)]?.focus()
  }

  /** Replace one position and keep the string at most `length` digits. */
  const writeAt = (index: number, digit: string) => {
    const next = value.padEnd(length, ' ').split('')
    next[index] = digit || ' '
    return next.join('').replace(/\s+$/, '').replace(DIGITS_ONLY, '').slice(0, length)
  }

  const handleChange = (index: number, raw: string) => {
    const digits = raw.replace(DIGITS_ONLY, '')
    if (!digits) {
      onChange(writeAt(index, ''))
      return
    }

    // A phone keyboard, or autofill, can deliver several digits into one box.
    if (digits.length > 1) {
      const merged = (value.slice(0, index) + digits).replace(DIGITS_ONLY, '').slice(0, length)
      onChange(merged)
      focusBox(merged.length)
      return
    }

    onChange(writeAt(index, digits))
    if (index < length - 1) focusBox(index + 1)
  }

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !value[index] && index > 0) {
      event.preventDefault()
      onChange(writeAt(index - 1, ''))
      focusBox(index - 1)
      return
    }
    // The group is LTR, so ArrowLeft always means "the box before this one".
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      focusBox(index - 1)
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      focusBox(index + 1)
    }
  }

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(DIGITS_ONLY, '').slice(0, length)
    if (!pasted) return
    event.preventDefault()
    onChange(pasted)
    focusBox(pasted.length)
  }

  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={describedBy || undefined}
      dir="ltr"
      className="flex justify-center gap-2 sm:gap-3"
    >
      {Array.from({ length }, (_, index) => (
        <input
          key={index}
          ref={(element) => {
            inputsRef.current[index] = element
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          value={value[index] ?? ''}
          disabled={disabled}
          aria-label={`الرقم ${index + 1} من ${length}`}
          aria-invalid={invalid ? true : undefined}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onBlur={onBlur}
          onFocus={(event) => event.target.select()}
          className={[
            'size-11 rounded-lg border bg-card text-center text-lg font-semibold text-secondary sm:size-12',
            'transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
            'disabled:cursor-not-allowed disabled:bg-surface/60',
            invalid ? 'border-error' : 'border-border-strong focus:border-primary',
          ].join(' ')}
        />
      ))}
    </div>
  )
}
