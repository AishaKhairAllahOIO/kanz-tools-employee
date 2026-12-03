import { Link, Navigate, useParams } from 'react-router-dom'

import { HeaderActions } from '@/features/account'
import { useOrderInspections } from '@/features/inspections'
import { AddressCard, TaskStatusBadge, useTask } from '@/features/tasks'
import type { DeliveryTaskDetail } from '@/features/tasks'
import { getErrorMessage } from '@/shared/api/errors'
import { AppBar } from '@/shared/components/AppBar'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingScreen } from '@/shared/components/LoadingScreen'
import { paths } from '@/shared/config/paths'

import { CompanyArrivalPanel } from '../components/CompanyArrivalPanel'
import { ReturnPickupPanel } from '../components/ReturnPickupPanel'
import { SettlementPanel } from '../components/SettlementPanel'
import { StepCard } from '../components/StepCard'
import type { StepState } from '../components/StepCard'
import { useReportedMissing } from '../hooks/useWorkflow'

/**
 * The return journey of one unit: collect it, bring it to the company, settle the
 * insurance.
 *
 * Stage comes from the task status (ASSIGNED -> nothing collected, IN_PROGRESS ->
 * collected, COMPLETED -> at the company). Settlement is allowed as soon as the unit
 * is collected — the backend does not wait for arrival — so it is offered from the
 * second stage on.
 */
export function ReturnTaskPage() {
  const { taskId } = useParams<{ taskId: string }>()
  if (!taskId) return <Navigate to={paths.tasks} replace />
  return <ReturnTaskLoader taskId={taskId} />
}

function ReturnTaskLoader({ taskId }: { taskId: string }) {
  const task = useTask(taskId)
  const header = <AppBar title="استلام إرجاع" backTo={paths.tasks} actions={<HeaderActions />} />

  if (task.isPending) {
    return (
      <div className="min-h-dvh bg-surface">
        {header}
        <LoadingScreen label="جارٍ تحميل المهمة…" />
      </div>
    )
  }

  if (task.isError) {
    return (
      <div className="min-h-dvh bg-surface">
        {header}
        <ErrorState
          message={getErrorMessage(task.error)}
          onRetry={() => {
            void task.refetch()
          }}
        />
      </div>
    )
  }

  if (task.data.taskType !== 'RETURN_PICKUP') {
    return <Navigate to={paths.orderDelivery(task.data.orderId)} replace />
  }

  return (
    <div className="min-h-dvh bg-surface">
      {header}
      <ReturnTaskView task={task.data} />
    </div>
  )
}

function ReturnTaskView({ task }: { task: DeliveryTaskDetail }) {
  const inspections = useOrderInspections(task.orderId)
  const reportedMissing = useReportedMissing(task.id)

  const collected = task.status === 'IN_PROGRESS' || task.status === 'COMPLETED'
  const arrived = task.status === 'COMPLETED'

  const returnReport = inspections.data?.find(
    (report) => report.stage === 'RETURN' && report.orderItemId === task.orderItemId,
  )

  const pickupState: StepState = collected ? 'done' : 'current'
  const arrivalState: StepState = arrived ? 'done' : collected ? 'current' : 'upcoming'
  const settleState: StepState = collected ? 'current' : 'upcoming'

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-4 pb-10">
      <section className="flex items-center justify-between gap-3 rounded-xl border border-border bg-white p-4">
        <p className="font-semibold text-secondary">حالة المهمة</p>
        <TaskStatusBadge status={task.status} />
      </section>

      {task.deliveryAddressSnapshot ? <AddressCard address={task.deliveryAddressSnapshot} /> : null}

      <StepCard
        number={1}
        title="استلام القطعة من العميل"
        state={pickupState}
        summary={collected ? 'تم استلام القطعة وفحصها.' : undefined}
      >
        {task.status === 'ASSIGNED' && reportedMissing ? (
          <p role="status" className="rounded-lg border border-error/30 bg-error/5 p-3 text-sm text-error">
            سُجّلت القطعة مفقودة. لا يمكن متابعة هذه المهمة من التطبيق — تواصل مع الإدارة.
          </p>
        ) : null}
        {task.status === 'ASSIGNED' && !reportedMissing ? (
          <ReturnPickupPanel taskId={task.id} orderId={task.orderId} unitId={task.unitId} />
        ) : null}
      </StepCard>

      <StepCard
        number={2}
        title="تسليم القطعة للشركة"
        state={arrivalState}
        summary={arrived ? 'وصلت القطعة إلى الشركة.' : undefined}
      >
        {task.status === 'IN_PROGRESS' ? (
          <CompanyArrivalPanel taskId={task.id} unitId={task.unitId} />
        ) : null}
      </StepCard>

      <StepCard
        number={3}
        title="تسوية التأمين"
        state={settleState}
        summary={collected ? undefined : 'تُفتح بعد استلام القطعة.'}
      >
        {collected && inspections.isPending ? <p className="text-sm text-muted">جارٍ التحميل…</p> : null}
        {collected && inspections.isError ? (
          <ErrorState
            message={getErrorMessage(inspections.error)}
            onRetry={() => {
              void inspections.refetch()
            }}
          />
        ) : null}
        {collected && returnReport ? (
          <SettlementPanel orderId={task.orderId} report={returnReport} />
        ) : null}
        {collected && inspections.data && !returnReport ? (
          <p className="text-sm text-muted">لا يوجد فحص إرجاع لهذه القطعة بعد.</p>
        ) : null}
        {returnReport ? (
          <Link
            to={paths.inspectionDetail(returnReport.id)}
            className="text-sm font-medium text-primary underline-offset-2 hover:underline"
          >
            عرض فحص الإرجاع
          </Link>
        ) : null}
      </StepCard>
    </main>
  )
}
