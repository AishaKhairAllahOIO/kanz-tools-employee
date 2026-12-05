import { useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'

import { HeaderActions } from '@/features/account'
import { AddressCard } from '@/features/tasks'
import type { DeliveryAddressSnapshot } from '@/features/tasks'
import { getErrorMessage } from '@/shared/api/errors'
import { AppBar } from '@/shared/components/AppBar'
import { Button } from '@/shared/components/Button'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingScreen } from '@/shared/components/LoadingScreen'
import { paths } from '@/shared/config/paths'
import { formatDateTime } from '@/shared/lib/formatDateTime'

import { useCompleteVisit, useVisit } from '../hooks/useVisit'
import { FEE_DISPOSITION_NOTES, FEE_UNKNOWN_NOTE, VISIT_STATUS_BADGE, VISIT_STATUS_LABELS } from '../lib/visitLabels'
import type { TechnicianVisit, VisitOutcome } from '../types'

/**
 * One technician visit: when, where, and the single thing to report afterwards.
 *
 * Reached from the "visit assigned" notification — the API has no visit list. The
 * technician does the job and then taps one of two buttons; either answer is final, so
 * each asks for a second tap first. After that the screen is read-only.
 */
export function VisitPage() {
  const { orderId } = useParams<{ orderId: string }>()
  if (!orderId) return <Navigate to={paths.tasks} replace />
  return <VisitView orderId={orderId} />
}

const CHOICES: Record<VisitOutcome, { label: string; warning: string; confirmLabel: string }> = {
  COMPLETED: {
    label: 'تمت الزيارة',
    warning: 'سيُسجَّل أنك أنهيت الزيارة بنجاح، ولا يمكن تغيير ذلك بعد التأكيد.',
    confirmLabel: 'تأكيد: تمت الزيارة',
  },
  UNABLE_TO_COMPLETE: {
    label: 'تعذّر إتمام الزيارة',
    warning: 'ستُلغى الزيارة وتُراجَع أجرتها مع العميل، ولا يمكن تغيير ذلك بعد التأكيد.',
    confirmLabel: 'تأكيد: تعذّر الإتمام',
  },
}

function VisitView({ orderId }: { orderId: string }) {
  const visit = useVisit(orderId)

  const header = <AppBar title="زيارة فنّي" backTo={paths.tasks} actions={<HeaderActions />} />

  if (visit.isPending) {
    return (
      <div className="min-h-dvh bg-surface">
        {header}
        <LoadingScreen label="جارٍ تحميل الزيارة…" />
      </div>
    )
  }

  if (visit.isError) {
    return (
      <div className="min-h-dvh bg-surface">
        {header}
        <ErrorState
          message={getErrorMessage(visit.error)}
          onRetry={() => {
            void visit.refetch()
          }}
        />
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-surface">
      {header}
      <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-4 py-4 pb-10">
        <VisitSummary visit={visit.data} />
        {visit.data.address ? (
          <AddressCard address={toSnapshot(visit.data.address)} title="عنوان الزيارة" />
        ) : null}
        <VisitOutcomeSection orderId={orderId} visit={visit.data} />
      </main>
    </div>
  )
}

/** The visit's address has no id and may lack a city or area; the shared card wants both. */
function toSnapshot(address: NonNullable<TechnicianVisit['address']>): DeliveryAddressSnapshot {
  return { ...address, id: '', city: address.city ?? '', area: address.area ?? '' }
}

function VisitSummary({ visit }: { visit: TechnicianVisit }) {
  return (
    <section className="rounded-xl border border-border-strong bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-semibold text-secondary">موعد الزيارة</h1>
        <span
          className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${VISIT_STATUS_BADGE[visit.status]}`}
        >
          {VISIT_STATUS_LABELS[visit.status]}
        </span>
      </div>

      <dl className="mt-3 flex flex-col gap-2 text-sm">
        <div className="flex gap-2">
          <dt className="shrink-0 text-muted">من:</dt>
          <dd className="text-secondary">{formatDateTime(visit.startsAt)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="shrink-0 text-muted">إلى:</dt>
          <dd className="text-secondary">{formatDateTime(visit.endsAt)}</dd>
        </div>
      </dl>
    </section>
  )
}

function VisitOutcomeSection({ orderId, visit }: { orderId: string; visit: TechnicianVisit }) {
  const complete = useCompleteVisit(orderId)
  const [choice, setChoice] = useState<VisitOutcome | null>(null)

  // Already reported — by this session or an earlier one. Read-only from here on.
  if (visit.outcome) {
    const done = visit.outcome === 'COMPLETED'
    const fee = complete.data?.feeDecision
    return (
      <section
        className={`rounded-xl border bg-card p-4 ${done ? 'border-success/30' : 'border-danger/30'}`}
      >
        <h2 className="font-semibold text-secondary">{done ? 'تمت الزيارة' : 'تعذّر إتمام الزيارة'}</h2>
        <p className="mt-1 text-sm text-muted">سُجّلت النتيجة في {formatDateTime(visit.submittedAt)}.</p>
        {done ? null : (
          <p className="mt-3 rounded-lg border border-border bg-surface p-3 text-sm text-secondary">
            {fee ? FEE_DISPOSITION_NOTES[fee.disposition] : FEE_UNKNOWN_NOTE}
          </p>
        )}
      </section>
    )
  }

  if (visit.status !== 'CONFIRMED') {
    return (
      <p className="rounded-xl border border-border bg-card p-4 text-center text-sm text-muted">
        {visit.status === 'PENDING'
          ? 'لم يُؤكَّد إسناد الزيارة بعد. ستتمكن من تسجيل نتيجتها بعد التأكيد.'
          : 'هذه الزيارة لم تعد متاحة.'}
      </p>
    )
  }

  return (
    <section className="rounded-xl border border-primary/50 bg-card p-4">
      <h2 className="font-semibold text-secondary">بعد انتهاء الزيارة</h2>
      <p className="mt-1 text-sm text-muted">سجّل نتيجة الزيارة. لا يمكن تغييرها بعد التأكيد.</p>

      <div className="mt-3 flex flex-col gap-3">
        {complete.isError ? (
          <p role="alert" className="rounded-lg border border-danger/40 bg-danger/5 p-3 text-sm text-danger">
            {getErrorMessage(complete.error)}
          </p>
        ) : null}

        {choice === null ? (
          <>
            <Button onClick={() => setChoice('COMPLETED')}>{CHOICES.COMPLETED.label}</Button>
            <Button variant="danger" onClick={() => setChoice('UNABLE_TO_COMPLETE')}>
              {CHOICES.UNABLE_TO_COMPLETE.label}
            </Button>
          </>
        ) : (
          <>
            <p role="status" className="rounded-lg border border-primary/40 bg-primary-soft p-3 text-sm text-secondary">
              {CHOICES[choice].warning}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row-reverse">
              <Button
                variant={choice === 'COMPLETED' ? 'primary' : 'danger'}
                disabled={complete.isPending}
                onClick={() => complete.mutate({ outcome: choice })}
              >
                {complete.isPending ? 'جارٍ التسجيل…' : CHOICES[choice].confirmLabel}
              </Button>
              <Button variant="secondary" disabled={complete.isPending} onClick={() => setChoice(null)}>
                رجوع
              </Button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
