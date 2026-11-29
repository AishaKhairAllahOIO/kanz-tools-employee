import { Link } from 'react-router-dom'

import { paths } from '@/shared/config/paths'

/** Catch-all 404 page — EMP-0. */
export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-sm font-medium text-slate-500">404</p>
      <h1 className="text-xl font-semibold text-slate-900">Page not found</h1>
      <p className="text-sm text-slate-600">
        That page doesn&apos;t exist, or it may have moved.
      </p>
      <Link
        to={paths.root}
        className="mt-2 inline-flex min-h-11 items-center rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"
      >
        Go back
      </Link>
    </div>
  )
}
