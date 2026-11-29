import { isRouteErrorResponse, useRouteError } from 'react-router-dom'

import { ErrorState } from '@/shared/components/ErrorState'

/**
 * Route-level error element — EMP-0.
 *
 * Its most important job is catching a failed lazy chunk load after a deploy, where
 * the only useful recovery is a reload.
 */
function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  return /dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(
    `${error.name} ${error.message}`,
  )
}

export function RouteError() {
  const error = useRouteError()

  if (isChunkLoadError(error)) {
    return (
      <ErrorState
        title="A new version is available"
        message="Reload the page to pick up the latest version of the app."
        onRetry={() => window.location.reload()}
        retryLabel="Reload"
      />
    )
  }

  if (isRouteErrorResponse(error)) {
    return (
      <ErrorState
        title={`Error ${error.status}`}
        message="That page could not be opened."
        onRetry={() => window.location.reload()}
        retryLabel="Reload"
      />
    )
  }

  return (
    <ErrorState
      message="Something went wrong while opening this page."
      onRetry={() => window.location.reload()}
      retryLabel="Reload"
    />
  )
}
