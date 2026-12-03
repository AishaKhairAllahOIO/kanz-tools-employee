import { Link } from 'react-router-dom'

import { BoxIcon, ChevronIcon, ClockIcon } from '@/shared/components/Icons'
import { paths } from '@/shared/config/paths'
import { formatDateTime } from '@/shared/lib/formatDateTime'

import type { OrderTaskGroup } from '../lib/groupTasks'

import { isTaskActionable } from '../lib/taskLabels'

import { TaskStatusBadge } from './TaskStatusBadge'

/**
 * One outbound ORDER, not one task.
 *
 * Every item on an order moves together — `dispatch` and `handover` take an
 * `orderId` — so a three-item order is one job and gets one card.
 *
 * The card is a container: the button at the bottom opens the order's delivery
 * screen (inspection progress, dispatch, handover), and each item row still links to
 * its own task for the address and timestamps.
 *
 * No product name, customer name or price appears here: no endpoint exposes an order
 * to an employee, so those fields have no data behind them. `number` is the card's
 * position in the list — a label to tell cards apart and to say aloud. Raw ids are not
 * shown anywhere in the interface: they mean nothing to the person holding the phone.
 */
export function OrderTaskCard({ group, number }: { group: OrderTaskGroup; number: number }) {
  const itemCount = group.tasks.length
  const isActionable = isTaskActionable(group.status)

  return (
    <li className="rounded-2xl border border-border bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-secondary">طلب {number}</p>
          <p className="mt-0.5 text-sm text-muted">
            تسليم للعميل · {itemCount === 1 ? 'قطعة واحدة' : `${itemCount} قطع`}
          </p>
        </div>

        <TaskStatusBadge status={group.status} />
      </div>

      {group.scheduledAt ? (
        <p className="mt-3 flex items-center gap-1.5 text-sm">
          <ClockIcon className="size-4 shrink-0 text-muted" />
          <span className="text-muted">الموعد:</span>
          <span className="text-secondary">{formatDateTime(group.scheduledAt)}</span>
        </p>
      ) : null}

      <ul className="mt-3 flex flex-col border-t border-border pt-1">
        {group.tasks.map((task, index) => (
          <li key={task.id}>
            <Link
              to={paths.taskDetail(task.id)}
              className="flex min-h-11 items-center justify-between gap-3 rounded-lg px-1 text-sm transition-colors hover:bg-surface"
            >
              <span className="flex items-center gap-1.5 text-muted">
                <BoxIcon />
                قطعة {index + 1}
              </span>
              <TaskStatusBadge status={task.status} />
            </Link>
          </li>
        ))}
      </ul>

      {/* Compact on purpose: a full-width slab of orange competes with the status. */}
      <Link
        to={paths.orderDelivery(group.orderId)}
        className={[
          'mt-2 flex h-10 items-center justify-center gap-1 rounded-xl px-4 text-sm font-semibold transition-colors sm:ms-auto sm:w-fit sm:px-6',
          isActionable
            ? 'bg-primary text-white shadow-sm shadow-primary/30 hover:bg-primary/90'
            : 'border border-border bg-white text-secondary hover:border-primary/50',
        ].join(' ')}
      >
        {isActionable ? 'متابعة التسليم' : 'عرض الطلب'}
        <ChevronIcon />
      </Link>
    </li>
  )
}
