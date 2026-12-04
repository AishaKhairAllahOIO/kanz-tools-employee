import { useSearchParams } from 'react-router-dom'

import { HeaderActions } from '@/features/account'
import { getErrorMessage } from '@/shared/api/errors'
import { AppBar } from '@/shared/components/AppBar'
import { BrandImage } from '@/shared/components/BrandImage'
import { EmptyState } from '@/shared/components/EmptyState'
import { ErrorState } from '@/shared/components/ErrorState'

import { OrderTaskCard } from '../components/OrderTaskCard'
import { ReturnTaskCard } from '../components/ReturnTaskCard'
import { ProgressTape } from '../components/ProgressTape'
import { TaskFilterBar } from '../components/TaskFilterBar'
import { useTasks } from '../hooks/useTasks'
import { partitionTasks } from '../lib/groupTasks'
import { matchesStatusFilter, readStatusFilter } from '../lib/statusFilter'
import type { StatusFilter } from '../lib/statusFilter'
import { isTaskFinished } from '../lib/taskLabels'
import { TASK_TYPES } from '../types'
import type { TaskStatus, TaskType } from '../types'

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
 * Two filters, both kept in the URL rather than in component state, so a reload, a
 * back navigation or a shared link all restore the same view:
 *   ?type=    sent to the API (it never splits an order's items)
 *   ?status=  applied here, after grouping, so an order card is never half-filtered
 * An unrecognised value falls back to "all" instead of reaching the API, where
 * `@IsIn` would reject it with a 400.
 */

/** One column on a phone, two from `md` up. Cards stretch to the row's tallest. */
const CARD_GRID = 'grid grid-cols-1 gap-4 md:grid-cols-2'

function readTypeFilter(raw: string | null): TaskType | 'ALL' {
  return TASK_TYPES.includes(raw as TaskType) ? (raw as TaskType) : 'ALL'
}

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const typeFilter = readTypeFilter(searchParams.get('type'))
  const statusFilter = readStatusFilter(searchParams.get('status'))

  const tasks = useTasks(typeFilter === 'ALL' ? {} : { taskType: typeFilter })

  const updateFilters = (type: TaskType | 'ALL', status: StatusFilter) => {
    const next: Record<string, string> = {}
    if (type !== 'ALL') next.type = type
    if (status !== 'ALL') next.status = status
    // `replace` so flipping filters does not stack history entries behind the employee.
    setSearchParams(next, { replace: true })
  }

  const { outbound: allOutbound, returns: allReturns } = partitionTasks(tasks.data ?? [])

  // Work still to do comes first; finished work moves into a collapsed section below.
  // Numbers are assigned on the UNFILTERED list, so "طلب 3" stays "طلب 3" whichever
  // status chip is selected.
  const sortOpenFirst = <T extends { status: TaskStatus }>(items: T[]) => [
    ...items.filter((item) => !isTaskFinished(item.status)),
    ...items.filter((item) => isTaskFinished(item.status)),
  ]
  const orderNumber = new Map(sortOpenFirst(allOutbound).map((group, i) => [group.orderId, i + 1]))
  const returnNumber = new Map(sortOpenFirst(allReturns).map((task, i) => [task.id, i + 1]))

  const outbound = allOutbound.filter((group) => matchesStatusFilter(group.status, statusFilter))
  const returns = allReturns.filter((task) => matchesStatusFilter(task.status, statusFilter))
  const isEmpty = !tasks.isPending && !tasks.isError && outbound.length === 0 && returns.length === 0

  const openOutbound = outbound.filter((group) => !isTaskFinished(group.status))
  const doneOutbound = outbound.filter((group) => isTaskFinished(group.status))
  const openReturns = returns.filter((task) => !isTaskFinished(task.status))
  const doneReturns = returns.filter((task) => isTaskFinished(task.status))
  const doneCount = doneOutbound.length + doneReturns.length
  const hasOpen = openOutbound.length + openReturns.length > 0

  // The progress card counts jobs (cards), ignoring the status chip but following the
  // type filter, so "تسليم للعميل" shows how far the deliveries alone have come.
  const liveJobs = [...allOutbound, ...allReturns].filter((job) => job.status !== 'CANCELLED')
  const doneJobs = liveJobs.filter((job) => job.status === 'COMPLETED').length

  // Counts come from what is loaded, before the status chip is applied. The type
  // filter is a server query, so with ALL selected every tab has a number; with one
  // type selected only that tab does (the others were never fetched).
  const typeCounts =
    typeFilter === 'ALL'
      ? {
          ALL: allOutbound.length + allReturns.length,
          DELIVERY_TO_CLIENT: allOutbound.length,
          RETURN_PICKUP: allReturns.length,
        }
      : { [typeFilter]: typeFilter === 'DELIVERY_TO_CLIENT' ? allOutbound.length : allReturns.length }

  return (
    <div className="min-h-dvh bg-surface">
      <AppBar title="مهامي" actions={<HeaderActions />} />

      <main className="mx-auto w-full max-w-4xl px-4 pt-3 pb-8">
        {!tasks.isPending && !tasks.isError ? (
          <div className="mb-3">
            <ProgressTape done={doneJobs} total={liveJobs.length} />
          </div>
        ) : null}

        <TaskFilterBar
          type={typeFilter}
          status={statusFilter}
          onTypeChange={(next) => updateFilters(next, statusFilter)}
          onStatusChange={(next) => updateFilters(typeFilter, next)}
          counts={typeCounts}
          hasMore={tasks.hasNextPage}
          disabled={tasks.isPending}
        />

        {/* Keyed by the filters so the cards play their entrance again on every change. */}
        <div className="mt-4" key={`${typeFilter}-${statusFilter}`}>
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
              description={
                statusFilter === 'ALL'
                  ? 'لم تُسند إليك أي مهمة ضمن هذا التصنيف حتى الآن.'
                  : 'لا توجد مهام تطابق الفلتر المحدد.'
              }
            />
          ) : null}

          {!tasks.isPending && !tasks.isError && !isEmpty && !hasOpen && statusFilter === 'ALL' ? (
            <p className="rounded-xl border border-border bg-white p-4 text-center text-sm text-muted">
              لا توجد مهام جارية. أنهيتَ كل ما أُسند إليك.
            </p>
          ) : null}

          {openOutbound.length > 0 ? (
            <section>
              <h2 className="mb-2 text-sm font-semibold text-muted">طلبات للتسليم</h2>
              <ul className={CARD_GRID}>
                {openOutbound.map((group, index) => (
                  <OrderTaskCard
                    key={group.orderId}
                    group={group}
                    number={orderNumber.get(group.orderId) ?? 0}
                    index={index}
                  />
                ))}
              </ul>
            </section>
          ) : null}

          {openReturns.length > 0 ? (
            <section className={openOutbound.length > 0 ? 'mt-6' : undefined}>
              <h2 className="mb-2 text-sm font-semibold text-muted">مهام الإرجاع</h2>
              <ul className={CARD_GRID}>
                {openReturns.map((task, index) => (
                  <ReturnTaskCard key={task.id} task={task} number={returnNumber.get(task.id) ?? 0} index={index} />
                ))}
              </ul>
            </section>
          ) : null}

          {doneCount > 0 ? (
            <details
              // Remounted per filter: `open` only seeds the initial state, and a chosen
              // "completed"/"cancelled" filter should show its results, not hide them.
              key={statusFilter}
              open={statusFilter !== 'ALL'}
              className={`group rounded-xl border border-border bg-white ${hasOpen ? 'mt-6' : ''}`}
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-semibold text-secondary">
                <span>
                  {statusFilter === 'CANCELLED' ? 'المهام الملغاة' : 'المهام المنتهية'} ({doneCount})
                </span>
                <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-180">
                  ▾
                </span>
              </summary>
              <div className="flex flex-col gap-4 border-t border-border p-3">
                {doneOutbound.length > 0 ? (
                  <ul className={CARD_GRID}>
                    {doneOutbound.map((group, index) => (
                      <OrderTaskCard
                        key={group.orderId}
                        group={group}
                        number={orderNumber.get(group.orderId) ?? 0}
                        index={index}
                      />
                    ))}
                  </ul>
                ) : null}
                {doneReturns.length > 0 ? (
                  <ul className={CARD_GRID}>
                    {doneReturns.map((task, index) => (
                      <ReturnTaskCard
                        key={task.id}
                        task={task}
                        number={returnNumber.get(task.id) ?? 0}
                        index={index}
                      />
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

      <ul aria-hidden="true" className={CARD_GRID}>
        {[0, 1, 2].map((index) => (
          <li key={index} className="h-40 animate-pulse rounded-2xl border border-border bg-white" />
        ))}
      </ul>
    </>
  )
}
