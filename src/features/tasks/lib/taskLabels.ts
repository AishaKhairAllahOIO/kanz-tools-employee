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
 * Colour is never the only signal — every badge also carries its Arabic label — so
 * these stay readable without relying on hue alone.
 */
export const TASK_STATUS_BADGE: Record<TaskStatus, string> = {
  PENDING: 'bg-surface text-muted border-border',
  ASSIGNED: 'bg-primary-soft text-secondary border-primary/40',
  IN_PROGRESS: 'bg-accent/10 text-accent border-accent/40',
  COMPLETED: 'bg-success/10 text-success border-success/40',
  CANCELLED: 'bg-error/5 text-error border-error/30',
}

/** A task the employee can still act on. Cancelled and completed work is read-only. */
export function isTaskActionable(status: TaskStatus): boolean {
  return status === 'ASSIGNED' || status === 'IN_PROGRESS'
}

/** Nothing left to do on it: completed or cancelled. */
export function isTaskFinished(status: TaskStatus): boolean {
  return status === 'COMPLETED' || status === 'CANCELLED'
}

/**
 * How far along a status is, 0..1, for the tape strip on a card. A rough visual cue,
 * not a measured quantity: assigned has barely started, in progress is past halfway.
 */
export const TASK_STATUS_PROGRESS: Record<TaskStatus, number> = {
  PENDING: 0,
  ASSIGNED: 0.25,
  IN_PROGRESS: 0.6,
  COMPLETED: 1,
  CANCELLED: 0,
}
