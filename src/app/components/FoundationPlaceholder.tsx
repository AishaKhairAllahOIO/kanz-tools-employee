/**
 * ⚠️ TEMPORARY FOUNDATION PLACEHOLDER — EMP-0 ONLY. ⚠️
 *
 * This exists for one reason: the app must render something at "/" so the
 * foundation can be built and verified. It is NOT a product screen, and it is
 * deliberately not a Login, Orders or Profile page.
 *
 * MUST BE REMOVED in EMP-1, when the real index route resolves (an authenticated
 * employee is redirected to /orders; a guest is redirected to /login).
 *
 * Do not add product content, data fetching or business logic here.
 */
export function FoundationPlaceholder() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 p-6">
      <p className="text-xs font-semibold tracking-wide text-amber-700 uppercase">
        Temporary foundation placeholder — EMP-0
      </p>
      <h1 className="text-2xl font-semibold text-slate-900">Kanz Tools — Employee</h1>
      <p className="text-sm text-slate-600">
        The application foundation is in place: routing, React Query, the Axios client,
        Tailwind CSS and the <code className="font-mono text-xs">app → features → shared</code>{' '}
        layer structure.
      </p>
      <p className="text-sm text-slate-600">
        No product feature is implemented yet, and no API contract is available. This screen
        is removed in EMP-1.
      </p>
    </div>
  )
}
