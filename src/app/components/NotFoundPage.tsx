import { Link } from 'react-router-dom'

import { paths } from '@/shared/config/paths'

/** Catch-all 404 page — EMP-0. */
export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-sm font-medium text-muted">404</p>
      <h1 className="text-xl font-semibold text-secondary">الصفحة غير موجودة</h1>
      <p className="text-sm text-muted">هذه الصفحة غير موجودة، أو ربما تم نقلها.</p>
      <Link
        to={paths.root}
        className="mt-2 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary/90"
      >
        العودة
      </Link>
    </div>
  )
}
