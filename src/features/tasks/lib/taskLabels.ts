import type { TaskStatus, TaskType } from '../types'

/**
 * Arabic copy for the task enums, plus the badge styling each status gets.
 *
 * One place, so a status cannot read "قيد التنفيذ" on the list and something else on
 * the detail page.
 */

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  DELIVERY_TO_CLIENT: 'تسليم للعميل',
  RETURN_PICKUP: 'استلام إرجاع',
}

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  PENDING: 'بالانتظار',
  ASSIGNED: 'مُسندة إليك',
  IN_PROGRESS: 'قيد التنفيذ',
  COMPLETED: 'مكتملة',
  CANCELLED: 'ملغاة',
}

/**
 * Badge classes per status.
 *
 * The four state palettes come from the shared design tokens, so a status looks the
 * same here as it does to the customer. Colour is never the only signal — every badge
 * also carries its Arabic label — so these stay readable without relying on hue alone.
 */
export const TASK_STATUS_BADGE: Record<TaskStatus, string> = {
  PENDING: 'border-border bg-surface text-muted',
  ASSIGNED: 'border-state-wait-text/25 bg-state-wait text-state-wait-text',
  IN_PROGRESS: 'border-state-active-text/25 bg-state-active text-state-active-text',
  COMPLETED: 'border-state-done-text/25 bg-state-done text-state-done-text',
  CANCELLED: 'border-state-bad-text/25 bg-state-bad text-state-bad-text',
}

/** A task the employee can still act on. Cancelled and completed work is read-only. */
export function isTaskActionable(status: TaskStatus): boolean {
  return status === 'ASSIGNED' || status === 'IN_PROGRESS'
}

/** Nothing left to do on it: completed or cancelled. */
export function isTaskFinished(status: TaskStatus): boolean {
  return status === 'COMPLETED' || status === 'CANCELLED'
}

