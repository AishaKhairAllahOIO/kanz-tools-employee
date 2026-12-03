import { Link, Navigate, useParams } from 'react-router-dom'

import { HeaderActions } from '@/features/account'
import { getErrorMessage } from '@/shared/api/errors'
import { AppBar } from '@/shared/components/AppBar'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingScreen } from '@/shared/components/LoadingScreen'
import { paths } from '@/shared/config/paths'
import { formatDateTime } from '@/shared/lib/formatDateTime'

import { AddressCard } from '../components/AddressCard'
import { TaskStatusBadge } from '../components/TaskStatusBadge'
import { useTask } from '../hooks/useTask'
import { TASK_TYPE_LABELS } from '../lib/taskLabels'
import type { DeliveryTaskDetail } from '../types'

/**
 * One task in full.
 *
 * Reached from a return card, or from an item row on an outbound order card.
 *
 * A 404 is shown as "not found or not assigned to you", because the server's query
 * filters by assignee and the two cases are deliberately indistinguishable.
 */
export function TaskDetailPage() {
  const { taskId } = useParams<{ taskId: string }>()

  // The route cannot match without the segment, but the param is typed optional.
  if (!taskId) return <Navigate to={paths.tasks} replace />

  return <TaskDetail taskId={taskId} />
}

function TaskDetail({ taskId }: { taskId: string }) {
  const task = useTask(taskId)

  if (task.isPending) {
    return (
      <div className="min-h-dvh bg-surface">
        <AppBar title="تفاصيل المهمة" backTo={paths.tasks} actions={<HeaderActions />} />
        <LoadingScreen label="جارٍ تحميل تفاصيل المهمة…" />
      </div>
    )
  }

  if (task.isError) {
    return (
      <div className="min-h-dvh bg-surface">
        <AppBar title="تفاصيل المهمة" backTo={paths.tasks} actions={<HeaderActions />} />
        <main className="mx-auto w-full max-w-3xl px-4 py-6">
          <ErrorState
            message={getErrorMessage(task.error)}
            onRetry={() => {
              void task.refetch()
            }}
          />
        </main>
      </div>
    )
  }

  const { data } = task

  return (
    <div className="min-h-dvh bg-surface">
      <AppBar
          title={TASK_TYPE_LABELS[data.taskType]}
          backTo={paths.tasks}
          actions={<HeaderActions />}
        />

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4">
        <section className="rounded-xl border border-border bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-semibold text-secondary">{TASK_TYPE_LABELS[data.taskType]}</h2>
            <TaskStatusBadge status={data.status} />
          </div>

          <dl className="mt-3 flex flex-col gap-2 text-sm">
            {/* A date the task has not reached yet is left out, not shown as a dash. */}
            {data.scheduledAt ? <Row label="الموعد">{formatDateTime(data.scheduledAt)}</Row> : null}
            {data.assignedAt ? <Row label="أُسندت في">{formatDateTime(data.assignedAt)}</Row> : null}
            {data.startedAt ? <Row label="بدأت في">{formatDateTime(data.startedAt)}</Row> : null}
            {data.completedAt ? <Row label="اكتملت في">{formatDateTime(data.completedAt)}</Row> : null}
          </dl>
        </section>

        <InspectionAction task={data} />
        <WorkflowAction task={data} />

        {data.deliveryAddressSnapshot ? (
          <AddressCard address={data.deliveryAddressSnapshot} />
        ) : (
          <p className="rounded-xl border border-border bg-white p-4 text-sm text-muted">
            لا يوجد عنوان تسليم مسجّل على هذا الطلب.
          </p>
        )}
      </main>
    </div>
  )
}

/**
 * The link into the pre-delivery inspection.
 *
 * Shown only for an outbound task the employee still has to act on. Whether the
 * inspection is already recorded, and whether the unit is in company custody, are
 * both invisible from here — the inspection page itself resolves them, which keeps
 * this page from pretending to know the answer.
 */
function InspectionAction({ task }: { task: DeliveryTaskDetail }) {
  if (task.taskType !== 'DELIVERY_TO_CLIENT' || task.status !== 'ASSIGNED') return null

  return (
    <Link
      to={paths.itemInspection(task.orderId, task.orderItemId)}
      className="flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
    >
      فحص القطعة قبل الإرسال
    </Link>
  )
}

/**
 * The way into the screen that acts on this task.
 *
 * Outbound tasks are driven per ORDER (dispatch and handover take an order id), so the
 * link goes to the order's delivery screen; a return task has its own screen. Both
 * stay visible once the work is finished so the result can still be read there.
 */
function WorkflowAction({ task }: { task: DeliveryTaskDetail }) {
  if (task.status === 'CANCELLED' || task.status === 'PENDING') return null

  const isReturn = task.taskType === 'RETURN_PICKUP'

  return (
    <Link
      to={isReturn ? paths.returnFlow(task.id) : paths.orderDelivery(task.orderId)}
      className="flex min-h-11 items-center justify-center rounded-lg border border-primary px-5 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft"
    >
      {isReturn ? 'متابعة الإرجاع' : 'متابعة تسليم الطلب'}
    </Link>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2">
      <dt className="shrink-0 text-muted">{label}:</dt>
      <dd className="text-secondary">{children}</dd>
    </div>
  )
}
