/**
 * Form-level error banner.
 *
 * `role="alert"` so a screen reader announces a failed submit without the employee
 * having to hunt for what changed.
 *
 * There is deliberately no request-id line: the backend's error envelope is exactly
 * `{ code, message, details }` and it sends no `X-Request-Id` header, so there is no
 * identifier to show.
 */
interface FormErrorAlertProps {
  message: string
  /** Shown when the server asked us to wait (429 with Retry-After). */
  retryAfterSeconds?: number
}

export function FormErrorAlert({ message, retryAfterSeconds }: FormErrorAlertProps) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-error/30 bg-error/5 p-3 text-start text-sm text-error"
    >
      <p>{message}</p>

      {retryAfterSeconds !== undefined && retryAfterSeconds > 0 ? (
        <p className="mt-1 text-xs">أعد المحاولة بعد {retryAfterSeconds} ثانية.</p>
      ) : null}
    </div>
  )
}
