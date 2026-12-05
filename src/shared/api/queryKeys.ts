/**
 * The central React Query key factory.
 *
 * Rule: no literal query key anywhere in the application. Every key comes from here,
 * so prefix invalidation stays predictable — invalidating `['tasks']` also refreshes
 * `['tasks','detail',id]`.
 *
 * Keys describe what the FRONTEND caches. They are namespaced by product area and
 * are not a statement about backend route shapes.
 */
export const queryKeys = {
  /** `GET /account/me`. */
  account: {
    all: ['account'] as const,
    me: () => [...queryKeys.account.all, 'me'] as const,
  },

  /** `GET /notifications` (list + unread count). */
  notifications: {
    all: ['notifications'] as const,
    list: () => [...queryKeys.notifications.all, 'list'] as const,
  },

  /** `GET /delivery/tasks` and `/delivery/tasks/{taskId}`. */
  tasks: {
    all: ['tasks'] as const,
    list: (filters: { taskType?: string; status?: string }) =>
      [...queryKeys.tasks.all, 'list', filters] as const,
    detail: (taskId: string) => [...queryKeys.tasks.all, 'detail', taskId] as const,
  },

  /** `GET /orders/{orderId}/condition-inspections`. */
  inspections: {
    all: ['inspections'] as const,
    byOrder: (orderId: string) => [...queryKeys.inspections.all, 'order', orderId] as const,
    detail: (inspectionId: string) =>
      [...queryKeys.inspections.all, 'detail', inspectionId] as const,
  },

  /** `GET /technician/orders/{orderId}/visit`. */
  visits: {
    all: ['visits'] as const,
    detail: (orderId: string) => [...queryKeys.visits.all, 'detail', orderId] as const,
  },

  /**
   * Client-side facts the workflow endpoints give no way to read back.
   *
   * There is no `GET` for a settlement or for a "missing" return event, so what the
   * app learns from a successful command is kept here for the rest of the session.
   * These entries are written with `setQueryData` and never fetched.
   */
  workflow: {
    all: ['workflow'] as const,
    settlement: (orderItemId: string) =>
      [...queryKeys.workflow.all, 'settlement', orderItemId] as const,
    reportedMissing: (taskId: string) =>
      [...queryKeys.workflow.all, 'missing', taskId] as const,
    /** Set when this session just collected the unit, so its insurance still has to be settled. */
    pendingSettlement: (taskId: string) =>
      [...queryKeys.workflow.all, 'pending-settlement', taskId] as const,
  },
} as const
