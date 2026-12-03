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
        title="يتوفر إصدار جديد"
        message="أعد تحميل الصفحة للحصول على أحدث إصدار من التطبيق."
        onRetry={() => window.location.reload()}
        retryLabel="إعادة التحميل"
      />
    )
  }

  if (isRouteErrorResponse(error)) {
    return (
      <ErrorState
        title={`خطأ ${error.status}`}
        message="تعذّر فتح هذه الصفحة."
        onRetry={() => window.location.reload()}
        retryLabel="إعادة التحميل"
      />
    )
  }

  return (
    <ErrorState
      message="حدث خطأ أثناء فتح هذه الصفحة."
      onRetry={() => window.location.reload()}
      retryLabel="إعادة التحميل"
    />
  )
}
