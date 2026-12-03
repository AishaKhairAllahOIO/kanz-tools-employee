import { Link } from 'react-router-dom'

import { ChevronIcon, ClockIcon } from '@/shared/components/Icons'
import { paths } from '@/shared/config/paths'
import { formatDateTime } from '@/shared/lib/formatDateTime'

import type { DeliveryTask } from '../types'

import { TaskStatusBadge } from './TaskStatusBadge'

/**
 * One return pickup.
 *
 * Returns are never grouped by order: `return-pickup` and `company-arrival` each
 * take a `taskId` and a single `unitId`, so every row is a separate journey with its
 * own inspection. The unit id is shown because it is what the employee confirms when
 * collecting the tool.
 *
 * The card opens the return screen, which owns pickup, company arrival and settlement;
 * the plain task detail is one tap further, from there.
 */
export function ReturnTaskCard({ task, number }: { task: DeliveryTask; number: number }) {
  return (
    <li>
      <Link
        to={paths.returnFlow(task.id)}
        className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm transition-colors hover:border-primary/50"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-bold text-secondary">إرجاع {number}</p>
            <p className="mt-0.5 text-sm text-muted">استلام من العميل</p>
          </div>
          <TaskStatusBadge status={task.status} />
        </div>

        {task.scheduledAt ? (
          <p className="flex items-center gap-1.5 text-sm">
            <ClockIcon className="size-4 shrink-0 text-muted" />
            <span className="text-muted">الموعد:</span>
            <span className="text-secondary">{formatDateTime(task.scheduledAt)}</span>
          </p>
        ) : null}

        <span className="flex items-center justify-end gap-1 text-sm font-semibold text-primary">
          فتح المهمة
          <ChevronIcon />
        </span>
      </Link>
    </li>
  )
}
