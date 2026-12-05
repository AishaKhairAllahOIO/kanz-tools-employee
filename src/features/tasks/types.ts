/**
 * Delivery task types.
 *
 * Mirrored from the backend on branch `integration/asmaa-sana`:
 *   - `src/database/enums.ts`                        the two enums
 *   - `src/modules/delivery/delivery-tasks.service.ts` the `taskView` SELECT list
 *   - `src/modules/delivery/dto/delivery-task.dto.ts`  the query parameters
 *   - `src/modules/orders/entities/orders.entities.ts` the address snapshot
 *
 * Timestamps arrive as ISO strings: the service runs raw SQL and the response is
 * JSON, so the `Date` objects in the entity are serialised on the way out.
 */

/**
 * What kind of trip the task is.
 *
 * Only two exist in this schema. `DELIVERY_TO_CLIENT` is the outbound leg and
 * `RETURN_PICKUP` the inbound one; they are driven by different endpoints and at
 * different granularity — see the note on `orderId` below.
 */
export type TaskType = 'DELIVERY_TO_CLIENT' | 'RETURN_PICKUP'

export const TASK_TYPES = ['DELIVERY_TO_CLIENT', 'RETURN_PICKUP'] as const

/** Lifecycle of a single task row. */
export type TaskStatus = 'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'

export const TASK_STATUSES = [
  'PENDING',
  'ASSIGNED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
] as const

/**
 * One task row, as `GET /delivery/tasks` returns it.
 *
 * There is exactly one task per order ITEM, so a single order with three items
 * produces three outbound tasks. That matters because the outbound commands
 * (`dispatch`, `handover`) act on the whole ORDER at once while the return commands
 * act on one task. The list therefore groups outbound rows by `orderId` — see
 * `lib/groupTasks.ts`.
 *
 * Payment and order facts come with the row (`amountDue`, `paymentMethod`,
 * `paymentStatus`, `orderNumber`, `unitTitle`), because no endpoint exposes the order
 * itself to an employee (`GET /orders/:id` is CLIENT-only). It still carries no
 * customer name.
 *
 * Payment belongs to the ORDER, so every task of an order repeats the same three
 * payment fields. `amountDue` is a decimal string in SYP: what is left to collect, and
 * "0" once the payment is PAID.
 */
export type PaymentMethod = 'CASH' | 'ONLINE_MOCK'
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED'

export interface DeliveryTask {
  id: string
  orderId: string
  orderItemId: string
  unitId: string
  taskType: TaskType
  status: TaskStatus
  assignedEmployeeId: string | null
  /** The admin who made the assignment. */
  assignedBy: string | null
  assignedAt: string | null
  scheduledAt: string | null
  startedAt: string | null
  completedAt: string | null
  createdAt: string
  /** What is left to collect, in SYP. Null when the order has no payment row. */
  amountDue: string | null
  paymentMethod: PaymentMethod | null
  paymentStatus: PaymentStatus | null
  orderNumber: string
  unitTitle: string | null
}

/**
 * The delivery address, frozen onto the order line at checkout.
 *
 * A snapshot, not a live address: it is what the customer entered when ordering, so
 * it does not change if they later edit their address book.
 *
 * `latitude`/`longitude` are strings because the column is `numeric` — parse them
 * only where a map actually needs numbers, and never do arithmetic on them as floats.
 */
export interface DeliveryAddressSnapshot {
  id: string
  label: string | null
  recipientName: string | null
  recipientPhone: string | null
  country: string | null
  city: string
  area: string
  street: string | null
  building: string | null
  floor: string | null
  apartment: string | null
  latitude: string | null
  longitude: string | null
  additionalDirections: string | null
}

/** `GET /delivery/tasks/{taskId}` — the row plus its address snapshot. */
export interface DeliveryTaskDetail extends DeliveryTask {
  /** Null when the order line carries no snapshot. */
  deliveryAddressSnapshot: DeliveryAddressSnapshot | null
}

/**
 * Query parameters for the list endpoint.
 *
 * `cursor` is opaque — it is a base64url blob the server builds from the last row's
 * `createdAt` and `id`. Pass back exactly what `nextCursor` gave; never construct,
 * parse or modify one, or the server answers 400 INVALID_CURSOR.
 */
export interface ListTasksParams {
  taskType?: TaskType
  status?: TaskStatus
  cursor?: string
  /** 1 to 100. The server defaults to 25. */
  pageSize?: number
}
