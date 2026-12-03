import { getErrorMessage } from '@/shared/api/errors'

/** A failed command, in words. Renders nothing when there is no error. */
export function InlineError({ error }: { error: unknown }) {
  if (!error) return null

  return (
    <p role="alert" className="rounded-lg border border-error/30 bg-error/5 p-3 text-sm text-error">
      {getErrorMessage(error)}
    </p>
  )
}
