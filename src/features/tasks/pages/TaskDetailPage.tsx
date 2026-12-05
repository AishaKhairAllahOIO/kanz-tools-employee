import { Link, Navigate, useParams } from 'react-router-dom'

import { HeaderActions } from '@/features/account'
import { getErrorMessage } from '@/shared/api/errors'
import { AppBar } from '@/shared/components/AppBar'
import { ErrorState } from '@/shared/components/ErrorState'
import { ChevronIcon } from '@/shared/components/Icons'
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
        <section className="animate-card-in rounded-xl border border-border-strong bg-card p-4 shadow-sm">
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

          {/* The next step sits on the card it acts on, compact, at the end of the row. */}
          {canInspect(data) || canFollow(data) ? (
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
              {canInspect(data) ? <InspectionAction task={data} /> : null}
              {canFollow(data) ? <WorkflowAction task={data} primary={!canInspect(data)} /> : null}
            </div>
          ) : null}
        </section>

        {data.deliveryAddressSnapshot ? (
          <AddressCard address={data.deliveryAddressSnapshot} />
        ) : (
          <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted">
            لا يوجد عنوان تسليم مسجّل على هذا الطلب.
          </p>
        )}
      </main>
    </div>
  )
}

const ACTION_BASE =
  'group inline-flex h-10 items-center justify-center gap-1 rounded-xl px-5 text-sm font-semibold transition-colors'
const ACTION_PRIMARY = `${ACTION_BASE} bg-primary text-white shadow-sm shadow-primary/30 hover:bg-primary/90`
const ACTION_SECONDARY = `${ACTION_BASE} border border-border bg-card text-secondary hover:border-primary/50`
const NUDGE = 'transition-transform duration-200 ltr:group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5'

/**
 * The pre-delivery inspection is offered only for an outbound task the employee still
 * has to act on. Whether it is already recorded, and whether the unit is in company
 * custody, are both invisible from here — the inspection page resolves them.
 */
function canInspect(task: DeliveryTaskDetail) {
  return task.taskType === 'DELIVERY_TO_CLIENT' && task.status === 'ASSIGNED'
}

/**
 * The way into the screen that acts on this task. Outbound tasks are driven per ORDER,
 * so the link goes to the order's delivery screen; a return has its own screen. Both
 * stay available once the work is finished so the result can still be read there.
 */
function canFollow(task: DeliveryTaskDetail) {
  return task.status !== 'CANCELLED' && task.status !== 'PENDING'
}

function InspectionAction({ task }: { task: DeliveryTaskDetail }) {
  return (
    <Link to={paths.itemInspection(task.orderId, task.orderItemId)} className={ACTION_PRIMARY}>
      فحص القطعة قبل الإرسال
      <ChevronIcon className={NUDGE} />
    </Link>
  )
}

/** Primary unless the inspection button is already the main call to action. */
function WorkflowAction({ task, primary }: { task: DeliveryTaskDetail; primary: boolean }) {
  const isReturn = task.taskType === 'RETURN_PICKUP'

  return (
    <Link
      to={isReturn ? paths.returnFlow(task.id) : paths.orderDelivery(task.orderId)}
      className={primary ? ACTION_PRIMARY : ACTION_SECONDARY}
    >
      {isReturn ? 'متابعة الإرجاع' : 'متابعة تسليم الطلب'}
      <ChevronIcon className={NUDGE} />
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
