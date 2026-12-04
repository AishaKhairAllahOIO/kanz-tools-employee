import { Navigate, useNavigate, useParams } from 'react-router-dom'

import { HeaderActions } from '@/features/account'
import { getErrorMessage, normalizeApiError } from '@/shared/api/errors'
import { AppBar } from '@/shared/components/AppBar'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingScreen } from '@/shared/components/LoadingScreen'
import { paths } from '@/shared/config/paths'
import { formatDateTime } from '@/shared/lib/formatDateTime'

import { InspectionForm } from '../components/InspectionForm'
import { InspectionSummary } from '../components/InspectionSummary'
import { useCreateInspection, useOrderInspections } from '../hooks/useInspections'
import type { ConditionInspection, CreateInspectionRequest } from '../types'

/**
 * Record — or read — the pre-delivery inspection for one item.
 *
 * The page asks the order's inspections first, because an item can only ever carry
 * one report per stage: if it already has one, the server would answer 409 and an
 * empty form would have been a trap. So the same route renders a form or a
 * read-only summary depending on what is already there.
 *
 * After a successful save the employee goes straight back to the order's delivery
 * screen, where the next item is waiting to be inspected. `replace` so Back does not
 * return to a form that has already been submitted. The order's inspection list is
 * invalidated by the save, so that screen shows the item as done.
 */
export function InspectionFormPage() {
  const { orderId, itemId } = useParams<{ orderId: string; itemId: string }>()

  if (!orderId || !itemId) return <Navigate to={paths.tasks} replace />

  return <InspectionFormView orderId={orderId} itemId={itemId} />
}

function InspectionFormView({ orderId, itemId }: { orderId: string; itemId: string }) {
  const inspections = useOrderInspections(orderId)
  const createInspection = useCreateInspection()
  const navigate = useNavigate()

  const existing = inspections.data?.find(
    (row) => row.orderItemId === itemId && row.stage === 'PRE_DELIVERY',
  )

  const handleSubmit = async (payload: CreateInspectionRequest) => {
    await createInspection.mutateAsync({ orderId, orderItemId: itemId, payload })
    navigate(paths.orderDelivery(orderId), { replace: true })
  }

  return (
    <div className="min-h-dvh bg-surface">
      <AppBar title="فحص قبل الإرسال" backTo={paths.orderDelivery(orderId)} actions={<HeaderActions />} />

      <main className="mx-auto w-full max-w-3xl px-4 py-4 pb-10">

        <div className="mt-4">
          {inspections.isPending ? <LoadingScreen label="جارٍ التحقّق من الفحص…" /> : null}

          {inspections.isError ? (
            <ErrorState
              message={inspectionsErrorMessage(inspections.error)}
              onRetry={() => {
                void inspections.refetch()
              }}
            />
          ) : null}

          {!inspections.isPending && !inspections.isError ? (
            existing ? (
              <RecordedInspection
                inspection={existing}
                justSaved={createInspection.isSuccess}
              />
            ) : (
              <InspectionForm
                onSubmit={handleSubmit}
                isPending={createInspection.isPending}
                error={createInspection.error}
              />
            )
          ) : null}
        </div>
      </main>
    </div>
  )
}

function RecordedInspection({
  inspection,
  justSaved,
}: {
  inspection: ConditionInspection
  justSaved: boolean
}) {
  return (
    <div className="flex flex-col gap-4">
      <p
        role="status"
        className={
          justSaved
            ? 'rounded-lg border border-success/30 bg-success/5 p-3 text-sm text-success'
            : 'rounded-lg border border-border bg-card p-3 text-sm text-muted'
        }
      >
        {justSaved
          ? 'تم حفظ الفحص بنجاح.'
          : 'سُجِّل فحص لهذه القطعة من قبل. لا يمكن تعديله أو حذفه.'}
      </p>

      <InspectionSummary inspection={inspection}>
        <dl className="mt-3 flex flex-col gap-2 text-sm">
          <div className="flex gap-2">
            <dt className="shrink-0 text-muted">وقت الفحص:</dt>
            <dd className="text-secondary">{formatDateTime(inspection.inspectedAt)}</dd>
          </div>
        </dl>
      </InspectionSummary>
    </div>
  )
}

/**
 * A 404 on the list means the employee has no task on this order, which is a
 * different problem from the order not existing — say the useful half.
 */
function inspectionsErrorMessage(error: unknown): string {
  const { code } = normalizeApiError(error)
  if (code === 'ORDER_NOT_FOUND') return 'هذا الطلب غير مُسند إليك.'
  return getErrorMessage(error)
}
