import { Link } from 'react-router-dom'

import { BoxIcon, ChevronIcon, ClockIcon } from '@/shared/components/Icons'
import { paths } from '@/shared/config/paths'
import { formatDateTime } from '@/shared/lib/formatDateTime'

import type { OrderTaskGroup } from '../lib/groupTasks'

import { isTaskActionable } from '../lib/taskLabels'
import type { TaskStatus } from '../types'

import { TaskStatusBadge } from './TaskStatusBadge'

/**
 * One outbound ORDER, not one task.
 *
 * Every item on an order moves together — `dispatch` and `handover` take an
 * `orderId` — so a three-item order is one job and gets one card.
 *
 * Layout, top to bottom: title and the status badge, the appointment, the item rows
 * (a compact per-status tally, only when the order has more than one item), then a footer with the piece count at the start and the action at the end.
 * A single-item order shows ONE status: the group's is the item's.
 *
 * No product name, customer name or price appears here: no endpoint exposes an order
 * to an employee, so those fields have no data behind them. `number` is the card's
 * position in the list — a label to tell cards apart and to say aloud. Raw ids are not
 * shown anywhere in the interface: they mean nothing to the person holding the phone.
 */
interface OrderTaskCardProps {
  group: OrderTaskGroup
  number: number
  /** Position in its list, used only to stagger the entrance animation. */
  index?: number
}

export function OrderTaskCard({ group, number, index = 0 }: OrderTaskCardProps) {
  const itemCount = group.tasks.length
  const isActionable = isTaskActionable(group.status)
  const countLabel = itemCount === 1 ? 'قطعة واحدة' : `${itemCount} قطع`
  // With one item the count doubles as the link to that item's address and timestamps.
  const statusSummary = Array.from(
    group.tasks.reduce((map, task) => map.set(task.status, (map.get(task.status) ?? 0) + 1), new Map<TaskStatus, number>()),
  )
  const singleTask = itemCount === 1 ? group.tasks[0] : undefined
  // What is being delivered. Distinct, in order; empty when the server sent no titles.
  const unitTitles = Array.from(new Set(group.tasks.flatMap((task) => (task.unitTitle ? [task.unitTitle] : []))))

  return (
    <li
      className="relative flex h-full animate-card-in flex-col gap-3 overflow-hidden rounded-xl border border-border-strong bg-card p-4 shadow-sm transition-[translate,box-shadow,border-color] duration-200 hover:border-primary/40 hover:shadow-md motion-safe:hover:-translate-y-0.5"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-secondary">طلب {number}</p>
          <p className="mt-0.5 text-sm text-muted">تسليم للعميل</p>
        </div>

        <TaskStatusBadge status={group.status} />
      </div>

      {unitTitles.length === 1 ? (
        <p className="truncate text-sm font-medium text-secondary" title={unitTitles[0]}>
          {unitTitles[0]}
        </p>
      ) : null}

      {/* Several products: small chips, two at most, then how many more — never a run-on sentence. */}
      {unitTitles.length > 1 ? (
        <ul className="flex flex-wrap gap-1.5" title={unitTitles.join('، ')}>
          {unitTitles.slice(0, 2).map((title) => (
            <li
              key={title}
              className="max-w-full truncate rounded-full border border-border bg-surface-soft px-2.5 py-1 text-xs font-medium text-secondary"
            >
              {title}
            </li>
          ))}
          {unitTitles.length > 2 ? (
            <li className="rounded-md border border-border px-2 py-1 text-xs font-medium text-muted">
              +{unitTitles.length - 2}
            </li>
          ) : null}
        </ul>
      ) : null}

      {group.scheduledAt ? (
        <p className="flex items-center gap-1.5 text-sm">
          <ClockIcon className="size-4 shrink-0 text-muted" />
          <span className="text-muted">الموعد:</span>
          <span className="text-secondary">{formatDateTime(group.scheduledAt)}</span>
        </p>
      ) : null}

      {itemCount > 1 ? (
        <div className="flex flex-wrap items-center gap-2">
          {statusSummary.map(([status, count]) => (
            <span key={status} className="inline-flex items-center gap-1.5 text-sm text-muted">
              <span className="font-semibold text-secondary">{count}</span>
              <TaskStatusBadge status={status} />
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border pt-3">
        {singleTask ? (
          <Link
            to={paths.taskDetail(singleTask.id)}
            className="flex min-h-10 items-center gap-1.5 rounded-lg px-1 text-sm text-muted transition-colors hover:text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <BoxIcon />
            {countLabel}
          </Link>
        ) : (
          <span className="flex items-center gap-1.5 px-1 text-sm text-muted">
            <BoxIcon />
            {countLabel}
          </span>
        )}

        <Link
          to={paths.orderDelivery(group.orderId)}
          className={[
            'group flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl px-4 text-sm font-semibold transition-colors',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
            isActionable
              ? 'bg-primary text-white shadow-sm shadow-primary/30 hover:bg-primary/90'
              : 'border border-border bg-card text-secondary hover:border-primary/50',
          ].join(' ')}
        >
          {isActionable ? 'متابعة التسليم' : 'عرض الطلب'}
          <ChevronIcon className="transition-transform duration-200 ltr:group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
        </Link>
      </div>
    </li>
  )
}
