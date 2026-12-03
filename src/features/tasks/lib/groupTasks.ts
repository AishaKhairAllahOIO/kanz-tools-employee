import type { DeliveryTask, TaskStatus } from '../types'

/**
 * Collapsing outbound tasks into one card per order.
 *
 * The backend writes one task per order ITEM, but the two outbound commands —
 * `PATCH /delivery/orders/{orderId}/dispatch` and `.../handover` — act on the whole
 * order and move every one of its tasks together. Showing three separate cards for
 * a three-item order would therefore offer three buttons that all do the same thing.
 *
 * Return tasks are deliberately NOT grouped: `return-pickup` and `company-arrival`
 * take a `taskId` and one `unitId`, so each is genuinely its own job.
 */

export interface OrderTaskGroup {
  orderId: string
  /** Every outbound task on this order, in the order the API returned them. */
  tasks: DeliveryTask[]
  /** One status for the group — see `deriveGroupStatus`. */
  status: TaskStatus
  /** Earliest scheduled time across the group, or null when none is scheduled. */
  scheduledAt: string | null
  /** Newest `createdAt` in the group; the sort key that preserves API ordering. */
  createdAt: string
}

/**
 * The status to show for a whole order.
 *
 * The least-advanced status wins, because the order is only as finished as its least
 * finished item: if two items are COMPLETED and one is still ASSIGNED, the employee
 * has work left and the card must say so.
 *
 * CANCELLED sits outside that ranking — a cancelled item is not "earlier" work, it is
 * removed work — so it is only the group's status when every task is cancelled.
 */
const PROGRESS_ORDER: TaskStatus[] = ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED']

export function deriveGroupStatus(tasks: DeliveryTask[]): TaskStatus {
  const live = tasks.filter((task) => task.status !== 'CANCELLED')
  if (live.length === 0) return 'CANCELLED'

  return live.reduce<TaskStatus>((lowest, task) => {
    const current = PROGRESS_ORDER.indexOf(task.status)
    const best = PROGRESS_ORDER.indexOf(lowest)
    return current < best ? task.status : lowest
  }, 'COMPLETED')
}

function earliest(values: Array<string | null>): string | null {
  const present = values.filter((value): value is string => Boolean(value))
  if (present.length === 0) return null
  return present.reduce((min, value) => (value < min ? value : min))
}

/**
 * Group outbound tasks by order, preserving the API's newest-first ordering.
 *
 * A `Map` is used rather than a plain object so insertion order is guaranteed: the
 * rows arrive sorted by `createdAt DESC`, and that is the order the cards keep.
 */
export function groupOutboundTasks(tasks: DeliveryTask[]): OrderTaskGroup[] {
  const groups = new Map<string, DeliveryTask[]>()

  for (const task of tasks) {
    const existing = groups.get(task.orderId)
    if (existing) existing.push(task)
    else groups.set(task.orderId, [task])
  }

  return Array.from(groups, ([orderId, orderTasks]) => ({
    orderId,
    tasks: orderTasks,
    status: deriveGroupStatus(orderTasks),
    scheduledAt: earliest(orderTasks.map((task) => task.scheduledAt)),
    createdAt: orderTasks.reduce(
      (newest, task) => (task.createdAt > newest ? task.createdAt : newest),
      orderTasks[0].createdAt,
    ),
  }))
}

/**
 * Split a mixed page of tasks into the two shapes the list renders.
 *
 * A page can contain both kinds when no `taskType` filter is applied.
 */
export function partitionTasks(tasks: DeliveryTask[]): {
  outbound: OrderTaskGroup[]
  returns: DeliveryTask[]
} {
  return {
    outbound: groupOutboundTasks(tasks.filter((task) => task.taskType === 'DELIVERY_TO_CLIENT')),
    returns: tasks.filter((task) => task.taskType === 'RETURN_PICKUP'),
  }
}
