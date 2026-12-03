import type { ButtonHTMLAttributes, ReactNode } from 'react'

/**
 * The orange primary action shared by all four auth screens.
 *
 * Full width on a phone, where it is the only thing to tap; a centred pill from the
 * `sm` breakpoint, matching the design. Disabled while a request is in flight, so a
 * duplicate submission is impossible.
 */
interface AuthSubmitButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
}

export function AuthSubmitButton({ children, className = '', ...props }: AuthSubmitButtonProps) {
  return (
    <div className="flex justify-center">
      <button
        {...props}
        className={[
          'min-h-11 w-full rounded-lg bg-primary px-8 text-base font-semibold text-white',
          'transition-colors hover:bg-primary/90',
          'disabled:cursor-not-allowed disabled:bg-primary/40',
          'sm:w-auto sm:min-w-44',
          className,
        ].join(' ')}
      >
        {children}
      </button>
    </div>
  )
}
