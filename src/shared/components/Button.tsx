import type { ButtonHTMLAttributes, ReactNode } from 'react'

/**
 * The application's button.
 *
 * Three intents, one shape. On a phone every variant is at least 44px tall and spans
 * the column — these are tapped one-handed, often outdoors, sometimes with gloves on.
 * From `sm` up the button shrinks to its content (40px tall, never narrower than
 * 10rem) instead of stretching across a wide card.
 *
 * `fullWidth` defaults to true for the phone behaviour above; pass `false` for a
 * button sitting inline with other controls at every size.
 */
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  fullWidth?: boolean
  children: ReactNode
}

const VARIANTS = {
  primary: 'bg-primary text-white hover:bg-primary/90 disabled:bg-primary/40',
  secondary:
    'border border-border bg-white text-secondary hover:border-primary/50 disabled:text-muted',
  ghost: 'text-primary hover:bg-primary-soft disabled:text-muted',
  danger: 'border border-error/30 bg-error/5 text-error hover:bg-error/10 disabled:text-error/40',
} as const

export function Button({
  variant = 'primary',
  fullWidth = true,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={[
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 sm:min-h-10',
        'text-sm font-semibold transition-colors',
        'disabled:cursor-not-allowed',
        fullWidth ? 'w-full sm:w-fit sm:min-w-40 sm:px-6' : '',
        VARIANTS[variant],
        className,
      ].join(' ')}
    >
      {children}
    </button>
  )
}
