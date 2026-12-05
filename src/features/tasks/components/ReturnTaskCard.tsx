import { Link } from 'react-router-dom'

import { BoxIcon, ChevronIcon, ClockIcon } from '@/shared/components/Icons'
import { paths } from '@/shared/config/paths'
import { formatDateTime } from '@/shared/lib/formatDateTime'

import { isTaskActionable } from '../lib/taskLabels'
import type { DeliveryTask } from '../types'

import { TaskStatusBadge } from './TaskStatusBadge'

/**
 * One return pickup.
 *
 * Returns are never grouped by order: `return-pickup` and `company-arrival` each
 * take a `taskId` and a single `unitId`, so every row is a separate journey with its
 * own inspection.
 *
 * Same anatomy as the outbound card (title and one status badge, appointment, then a
 * footer with the piece at the start and the action at the end), so a mixed list
 * reads as one family. The whole card is the link; the action is its visible label.
 * It opens the return screen, which owns pickup, company arrival and settlement.
 */
interface ReturnTaskCardProps {
  task: DeliveryTask
  number: number
  /** Position in its list, used only to stagger the entrance animation. */
  index?: number
}

export function ReturnTaskCard({ task, number, index = 0 }: ReturnTaskCardProps) {
  const isActionable = isTaskActionable(task.status)

  return (
    <li className="h-full animate-card-in" style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}>
      <Link
        to={paths.returnFlow(task.id)}
        className="group relative flex h-full flex-col gap-3 overflow-hidden rounded-xl border border-border-strong bg-card p-4 shadow-sm transition-[translate,box-shadow,border-color] duration-200 hover:border-primary/40 hover:shadow-md motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-bold text-secondary">إرجاع {number}</p>
            <p className="mt-0.5 text-sm text-muted">استلام من العميل</p>
          </div>
          <TaskStatusBadge status={task.status} />
        </div>

        {task.unitTitle ? (
          <p className="truncate text-sm font-medium text-secondary" title={task.unitTitle}>
            {task.unitTitle}
          </p>
        ) : null}

        {task.scheduledAt ? (
          <p className="flex items-center gap-1.5 text-sm">
            <ClockIcon className="size-4 shrink-0 text-muted" />
            <span className="text-muted">الموعد:</span>
            <span className="text-secondary">{formatDateTime(task.scheduledAt)}</span>
          </p>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border pt-3">
          <span className="flex items-center gap-1.5 px-1 text-sm text-muted">
            <BoxIcon />
            قطعة واحدة
          </span>

          <span
            className={[
              'flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl px-4 text-sm font-semibold',
              isActionable
                ? 'bg-primary text-white shadow-sm shadow-primary/30'
                : 'border border-border bg-card text-secondary',
            ].join(' ')}
          >
            {isActionable ? 'فتح المهمة' : 'عرض المهمة'}
            <ChevronIcon className="transition-transform duration-200 ltr:group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
          </span>
        </div>
      </Link>
    </li>
  )
}
