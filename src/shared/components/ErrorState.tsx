import type { ReactNode } from 'react'

/**
 * Generic error state with an optional retry.
 *
 * Takes already-normalized copy as a prop; it never inspects an error object and
 * never knows which product area it is rendering for. Callers pass
 * `getErrorMessage(error)` from `shared/api/errors`.
 */
interface ErrorStateProps {
  title?: string
  message: string
  onRetry?: () => void
  retryLabel?: string
  action?: ReactNode
}

export function ErrorState({
  title = 'حدث خطأ',
  message,
  onRetry,
  retryLabel = 'إعادة المحاولة',
  action,
}: ErrorStateProps) {
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-3 p-6 text-center">
      <h2 className="text-lg font-semibold text-secondary">{title}</h2>
      <p className="text-sm text-muted">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 min-h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
        >
          {retryLabel}
        </button>
      ) : null}
      {action}
    </div>
  )
}
