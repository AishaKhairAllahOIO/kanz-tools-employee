import { useAccount } from '@/features/account'
import { useLogout } from '@/features/auth'
import { useSessionStore } from '@/shared/stores/sessionStore'

/**
 * ⚠️ TEMPORARY SIGNED-IN SCREEN. ⚠️
 *
 * It exists so the auth layer can be exercised end to end: sign in, see who is signed
 * in, sign out, and let one protected request drive refresh and 401 handling.
 *
 * It is NOT the employee's landing screen — the task list replaces it.
 * Do not add product content or business logic here.
 *
 * The two sources of truth it shows are deliberately different:
 *  - the name and phone come from `GET /account/me`, the only endpoint that has them
 *  - the roles come from the access token's claims, because no endpoint returns them
 */
export function SignedInPlaceholder() {
  const claims = useSessionStore((state) => state.claims)
  const account = useAccount()
  const logout = useLogout()

  const roles = claims?.roles ?? []

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-5 p-6">
      <p className="text-xs font-semibold tracking-wide text-primary">
        شاشة مؤقتة — تُستبدل بقائمة المهام
      </p>

      <h1 className="text-2xl font-bold text-secondary">تم تسجيل الدخول</h1>

      <dl className="flex flex-col gap-3 rounded-xl border border-border bg-white p-4 text-sm">
        <div className="flex flex-wrap gap-x-2">
          <dt className="font-medium text-muted">الاسم:</dt>
          <dd className="text-secondary">
            {account.isPending ? '…' : (account.data?.fullName ?? '—')}
          </dd>
        </div>

        <div className="flex flex-wrap gap-x-2">
          <dt className="font-medium text-muted">رقم الموبايل:</dt>
          <dd className="text-secondary" dir="ltr">
            {account.isPending ? '…' : (account.data?.phone ?? '—')}
          </dd>
        </div>

        <div className="flex flex-wrap gap-x-2">
          <dt className="font-medium text-muted">الأدوار:</dt>
          <dd className="text-secondary" dir="ltr">
            {roles.length > 0 ? roles.join('، ') : '—'}
          </dd>
        </div>

        <div className="flex flex-wrap gap-x-2">
          <dt className="font-medium text-muted">معرّف الموظف:</dt>
          <dd className="text-secondary break-all" dir="ltr">
            {claims?.employeeId ?? '—'}
          </dd>
        </div>
      </dl>

      {account.isError ? (
        <p role="alert" className="rounded-lg border border-error/30 bg-error/5 p-3 text-sm text-error">
          تعذّر تحميل بيانات الحساب.
        </p>
      ) : null}

      <button
        type="button"
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
        className="min-h-11 w-full rounded-lg bg-primary px-4 text-base font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary/40"
      >
        {logout.isPending ? 'جارٍ تسجيل الخروج…' : 'تسجيل الخروج'}
      </button>
    </div>
  )
}
