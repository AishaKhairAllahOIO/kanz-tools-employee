import type { ReactNode } from 'react'

/**
 * Generic empty state.
 * Content is supplied by the caller, so this stays product-agnostic.
 */
interface EmptyStateProps {
  title: string
  description?: string
  action?: ReactNode
  /** An optional picture above the title, e.g. a `BrandImage`. */
  illustration?: ReactNode
}

export function EmptyState({ title, description, action, illustration }: EmptyStateProps) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-2 p-8 text-center">
      {illustration}
      <h2 className="text-base font-semibold text-secondary">{title}</h2>
      {description ? <p className="text-sm text-muted">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}
