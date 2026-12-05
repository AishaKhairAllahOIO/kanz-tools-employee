import { Link, Navigate, useParams } from 'react-router-dom'

import { HeaderActions } from '@/features/account'
import { useOrderInspections } from '@/features/inspections'
import { TaskStatusBadge, useOrderOutboundTasks } from '@/features/tasks'
import { getErrorMessage } from '@/shared/api/errors'
import { AppBar } from '@/shared/components/AppBar'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingScreen } from '@/shared/components/LoadingScreen'
import { paths } from '@/shared/config/paths'

import { DeliveredCelebration } from '../components/DeliveredCelebration'
import { DispatchPanel } from '../components/DispatchPanel'
import { HandoverPanel } from '../components/HandoverPanel'
import { StepCard } from '../components/StepCard'
import type { StepState } from '../components/StepCard'

/**
 * The outbound journey of one order: inspect every item, leave the company, hand over.
 *
 * Where the order stands is derived, not read — an employee cannot fetch an order — so
 * the stage comes from the order's tasks (the least advanced one decides) and the
 * inspection list. Each stage is a card; the current one carries the controls.
 */
export function OrderDeliveryPage() {
  const { orderId } = useParams<{ orderId: string }>()
  if (!orderId) return <Navigate to={paths.tasks} replace />
  return <OrderDeliveryView orderId={orderId} />
}

function OrderDeliveryView({ orderId }: { orderId: string }) {
  const outbound = useOrderOutboundTasks(orderId)
  const inspections = useOrderInspections(orderId)

  const header = <AppBar title="تسليم الطلب" backTo={paths.tasks} actions={<HeaderActions />} />

  if (outbound.isPending || inspections.isPending) {
    return (
      <div className="min-h-dvh bg-surface">
        {header}
        <LoadingScreen label="جارٍ تحميل الطلب…" />
      </div>
    )
  }

  const failure = outbound.isError ? outbound.error : inspections.isError ? inspections.error : null
  if (failure) {
    return (
      <div className="min-h-dvh bg-surface">
        {header}
        <ErrorState
          message={getErrorMessage(failure)}
          onRetry={() => {
            outbound.refetch()
            void inspections.refetch()
          }}
        />
      </div>
    )
  }

  if (outbound.tasks.length === 0 || outbound.status === null) {
    return (
      <div className="min-h-dvh bg-surface">
        {header}
        <ErrorState title="لا توجد مهام" message="لا توجد مهام تسليم لهذا الطلب ضمن مهامك." />
      </div>
    )
  }

  const live = outbound.tasks.filter((task) => task.status !== 'CANCELLED')
  const inspected = new Set(
    (inspections.data ?? [])
      .filter((report) => report.stage === 'PRE_DELIVERY')
      .map((report) => report.orderItemId),
  )
  const remaining = live.filter((task) => !inspected.has(task.orderItemId)).length
  const allInspected = remaining === 0

  const status = outbound.status
  const dispatched = status === 'IN_PROGRESS' || status === 'COMPLETED'
  const delivered = status === 'COMPLETED'

  const inspectState: StepState = dispatched || allInspected ? 'done' : 'current'
  const dispatchState: StepState = dispatched ? 'done' : allInspected ? 'current' : 'upcoming'
  const handoverState: StepState = delivered ? 'done' : dispatched ? 'current' : 'upcoming'

  return (
    <div className="min-h-dvh bg-surface">
      {header}

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-4 pb-10">
        <section className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <p className="font-semibold text-secondary">حالة الطلب</p>
          <TaskStatusBadge status={status} />
        </section>

        <StepCard
          number={1}
          title="فحص القطع"
          state={inspectState}
          summary={
            remaining === 0
              ? 'تم فحص كل القطع.'
              : dispatched
                ? `لا يوجد سجل فحص لـ ${remaining} من ${live.length}.`
                : `بقي ${remaining} من ${live.length} بلا فحص.`
          }
        >
          <ul className="flex flex-col gap-2">
            {live.map((task, index) => {
              const done = inspected.has(task.orderItemId)

              // Once the order has left the company the backend refuses a pre-delivery
              // inspection, so an unrecorded item is shown as a plain row, not a link
              // into a form that can only fail.
              if (!done && dispatched) {
                return (
                  <li
                    key={task.id}
                    className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                  >
                    <span className="text-secondary">قطعة {index + 1}</span>
                    <span className="text-muted">لا يوجد سجل فحص</span>
                  </li>
                )
              }

              return (
                <li key={task.id}>
                  <Link
                    to={paths.itemInspection(orderId, task.orderItemId)}
                    className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm hover:border-primary/50"
                  >
                    <span className="text-secondary">قطعة {index + 1}</span>
                    <span className={done ? 'text-success' : 'font-medium text-primary'}>
                      {done ? 'تم الفحص' : 'افحص الآن'}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </StepCard>

        <StepCard
          number={2}
          title="الانطلاق من الشركة"
          state={dispatchState}
          summary={dispatched ? 'الطلب في الطريق إلى العميل.' : undefined}
        >
          {!dispatched ? <DispatchPanel orderId={orderId} ready={allInspected} /> : null}
        </StepCard>

        <StepCard
          number={3}
          title="التسليم للعميل"
          state={handoverState}
          summary={delivered ? 'تم تسليم الطلب.' : undefined}
        >
          {handoverState === 'current' ? <HandoverPanel orderId={orderId} payment={outbound.payment} /> : null}
        </StepCard>
      </main>

      <DeliveredCelebration delivered={delivered} />
    </div>
  )
}
