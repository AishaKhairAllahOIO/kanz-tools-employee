import type { ReactNode } from 'react'

import { HeaderActions, useAccount } from '@/features/account'
import { useLogout } from '@/features/auth'
import { getErrorMessage } from '@/shared/api/errors'
import { AppBar } from '@/shared/components/AppBar'
import { Avatar } from '@/shared/components/Avatar'
import { Button } from '@/shared/components/Button'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingScreen } from '@/shared/components/LoadingScreen'
import type { AccountStatus } from '@/shared/types/api'

import { NameForm } from '../components/NameForm'

/**
 * The employee's own account.
 *
 * Everything shown comes from `GET /account/me` (name, phone, status, phone
 * verification). No internal ids are shown anywhere in the app. The backend has no
 * employee-profile endpoint, so there is no photo, code or statistics here, and the
 * phone is read-only — the API only lets the name change.
 */
const STATUS_LABELS: Record<AccountStatus, string> = {
  ACTIVE: 'نشط',
  SUSPENDED: 'موقوف',
  DELETED: 'محذوف',
}

export function ProfilePage() {
  const account = useAccount()
  const logout = useLogout()

  const header = <AppBar title="حسابي" actions={<HeaderActions />} />

  if (account.isPending) {
    return (
      <div className="min-h-dvh bg-surface">
        {header}
        <LoadingScreen label="جارٍ تحميل بياناتك…" />
      </div>
    )
  }

  if (account.isError) {
    return (
      <div className="min-h-dvh bg-surface">
        {header}
        <ErrorState
          message={getErrorMessage(account.error)}
          onRetry={() => {
            void account.refetch()
          }}
        />
      </div>
    )
  }

  const profile = account.data
  const verifiedAt = profile.phoneVerifiedAt
    ? new Date(profile.phoneVerifiedAt).toLocaleDateString('ar', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null

  return (
    <div className="min-h-dvh bg-surface">
      {header}

      <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-4 py-5 pb-10">
        <section className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-5 text-center">
          <Avatar className="size-20 ring-4 ring-primary-soft" />
          <h1 className="text-lg font-bold text-secondary">{profile.fullName}</h1>
          <p dir="ltr" className="text-sm text-muted">
            {profile.phone}
          </p>
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-3 font-semibold text-secondary">تعديل الاسم</h2>
          {/* Keyed on the saved name so the field resets if the server's value changes. */}
          <NameForm key={profile.fullName} currentName={profile.fullName} />
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-3 font-semibold text-secondary">بيانات الحساب</h2>
          <dl className="flex flex-col divide-y divide-border text-sm">
            <Row label="رقم الهاتف">
              <bdi dir="ltr">{profile.phone}</bdi>
            </Row>
            <Row label="حالة الحساب">{STATUS_LABELS[profile.status]}</Row>
            <Row label="توثيق الهاتف">{verifiedAt ? `موثّق — ${verifiedAt}` : 'غير موثّق'}</Row>
          </dl>
          <p className="mt-3 text-xs text-muted">لا يمكن تغيير رقم الهاتف من التطبيق.</p>
        </section>

        <Button variant="danger" disabled={logout.isPending} onClick={() => logout.mutate()}>
          {logout.isPending ? 'جارٍ تسجيل الخروج…' : 'تسجيل الخروج'}
        </Button>
      </main>
    </div>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 text-end font-medium text-secondary [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}
