import { TASK_STATUS_BADGE, TASK_STATUS_LABELS } from '../lib/taskLabels'
import type { TaskStatus } from '../types'

/**
 * A status pill.
 *
 * The Arabic label is always rendered, so the colour is reinforcement and never the
 * only carrier of meaning.
 */
export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TASK_STATUS_BADGE[status]}`}
    >
      {TASK_STATUS_LABELS[status]}
    </span>
  )
}
