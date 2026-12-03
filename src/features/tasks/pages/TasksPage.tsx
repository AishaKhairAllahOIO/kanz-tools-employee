import { useSearchParams } from 'react-router-dom'

import { HeaderActions } from '@/features/account'
import { getErrorMessage } from '@/shared/api/errors'
import { AppBar } from '@/shared/components/AppBar'
import { BrandImage } from '@/shared/components/BrandImage'
import { EmptyState } from '@/shared/components/EmptyState'
import { ErrorState } from '@/shared/components/ErrorState'

import { OrderTaskCard } from '../components/OrderTaskCard'
import { ReturnTaskCard } from '../components/ReturnTaskCard'
import { TaskTypeTabs } from '../components/TaskTypeTabs'
import { useTasks } from '../hooks/useTasks'
import { partitionTasks } from '../lib/groupTasks'
import { isTaskFinished } from '../lib/taskLabels'
import { TASK_TYPES } from '../types'
import type { TaskType } from '../types'

/**
 * The employee's work list.
 *
 * Two shapes on one screen, because the backend models them differently:
 *   outbound  grouped into one card per ORDER (dispatch/handover move an order)
 *   returns   one card per TASK (each return is its own unit and inspection)
 *
 * Open work is listed first; completed and cancelled work sits in a collapsed section
 * below it, so the screen opens on what the employee still has to do.
 *
 * The type filter lives in the URL rather than in component state, so a reload, a
 * back navigation or a shared link all restore the same view. An unrecognised value
 * in the query string falls back to "all" instead of sending it to the API, where
 * `@IsIn` would reject it with a 400.
 */

function readTypeFilter(raw: string | null): TaskType | 'ALL' {
  return TASK_TYPES.includes(raw as TaskType) ? (raw as TaskType) : 'ALL'
}

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const typeFilter = readTypeFilter(searchParams.get('type'))

  const tasks = useTasks(typeFilter === 'ALL' ? {} : { taskType: typeFilter })

  const handleTypeChange = (next: TaskType | 'ALL') => {
    // `replace` so flipping tabs does not stack history entries behind the employee.
    setSearchParams(next === 'ALL' ? {} : { type: next }, { replace: true })
  }

  const { outbound, returns } = partitionTasks(tasks.data ?? [])
  const isEmpty = !tasks.isPending && !tasks.isError && outbound.length === 0 && returns.length === 0

  // Work still to do comes first; finished work moves into a collapsed section below.
  // Numbers run through the whole list in that order, so no two cards share one.
  const openOutbound = outbound.filter((group) => !isTaskFinished(group.status))
  const doneOutbound = outbound.filter((group) => isTaskFinished(group.status))
  const openReturns = returns.filter((task) => !isTaskFinished(task.status))
  const doneReturns = returns.filter((task) => isTaskFinished(task.status))
  const orderNumber = new Map([...openOutbound, ...doneOutbound].map((group, i) => [group.orderId, i + 1]))
  const returnNumber = new Map([...openReturns, ...doneReturns].map((task, i) => [task.id, i + 1]))
  const doneCount = doneOutbound.length + doneReturns.length
  const hasOpen = openOutbound.length + openReturns.length > 0

  return (
    <div className="min-h-dvh bg-surface">
      <AppBar title="مهامي" actions={<HeaderActions />} />

      <main className="mx-auto w-full max-w-3xl px-4 py-4">
        <TaskTypeTabs value={typeFilter} onChange={handleTypeChange} disabled={tasks.isPending} />

        <div className="mt-4">
          {tasks.isPending ? <TaskListSkeleton /> : null}

          {tasks.isError ? (
            <ErrorState
              message={getErrorMessage(tasks.error)}
              onRetry={() => {
                void tasks.refetch()
              }}
            />
          ) : null}

          {isEmpty ? (
            <EmptyState
              illustration={
                <BrandImage
                  name="helmet"
                  sizes="(min-width: 448px) 320px, 80vw"
                  className="mb-2 w-full max-w-xs rounded-2xl object-cover shadow-sm"
                />
              }
              title="لا توجد مهام"
              description="لم تُسند إليك أي مهمة ضمن هذا التصنيف حتى الآن."
            />
          ) : null}

          {!tasks.isPending && !tasks.isError && !isEmpty && !hasOpen ? (
            <p className="rounded-xl border border-border bg-white p-4 text-center text-sm text-muted">
              لا توجد مهام جارية. أنهيتَ كل ما أُسند إليك.
            </p>
          ) : null}

          {openOutbound.length > 0 ? (
            <section>
              <h2 className="mb-2 text-sm font-semibold text-muted">طلبات للتسليم</h2>
              <ul className="flex flex-col gap-3">
                {openOutbound.map((group) => (
                  <OrderTaskCard key={group.orderId} group={group} number={orderNumber.get(group.orderId) ?? 0} />
                ))}
              </ul>
            </section>
          ) : null}

          {openReturns.length > 0 ? (
            <section className={openOutbound.length > 0 ? 'mt-6' : undefined}>
              <h2 className="mb-2 text-sm font-semibold text-muted">مهام الإرجاع</h2>
              <ul className="flex flex-col gap-3">
                {openReturns.map((task) => (
                  <ReturnTaskCard key={task.id} task={task} number={returnNumber.get(task.id) ?? 0} />
                ))}
              </ul>
            </section>
          ) : null}

          {doneCount > 0 ? (
            <details className="group mt-6 rounded-xl border border-border bg-white">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-semibold text-secondary">
                <span>المهام المنتهية ({doneCount})</span>
                <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-180">
                  ▾
                </span>
              </summary>
              <div className="flex flex-col gap-3 border-t border-border p-3">
                {doneOutbound.length > 0 ? (
                  <ul className="flex flex-col gap-3">
                    {doneOutbound.map((group) => (
                      <OrderTaskCard key={group.orderId} group={group} number={orderNumber.get(group.orderId) ?? 0} />
                    ))}
                  </ul>
                ) : null}
                {doneReturns.length > 0 ? (
                  <ul className="flex flex-col gap-3">
                    {doneReturns.map((task) => (
                      <ReturnTaskCard key={task.id} task={task} number={returnNumber.get(task.id) ?? 0} />
                    ))}
                  </ul>
                ) : null}
              </div>
            </details>
          ) : null}

          {tasks.hasNextPage ? (
            <button
              type="button"
              onClick={() => {
                void tasks.fetchNextPage()
              }}
              disabled={tasks.isFetchingNextPage}
              className="mt-5 min-h-11 w-full rounded-lg border border-border bg-white px-4 text-sm font-semibold text-secondary transition-colors hover:border-primary/50 disabled:cursor-not-allowed disabled:text-muted"
            >
              {tasks.isFetchingNextPage ? 'جارٍ التحميل…' : 'تحميل المزيد'}
            </button>
          ) : null}
        </div>
      </main>
    </div>
  )
}

/**
 * Placeholder cards sized like the real ones, so the list does not jump when the
 * data lands. `aria-hidden` plus a live status message: a screen reader is told the
 * list is loading rather than read three empty boxes.
 */
function TaskListSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">
        جارٍ تحميل المهام…
      </p>

      <ul aria-hidden="true" className="flex flex-col gap-3">
        {[0, 1, 2].map((index) => (
          <li key={index} className="h-32 animate-pulse rounded-xl border border-border bg-white" />
        ))}
      </ul>
    </>
  )
}
