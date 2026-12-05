/**
 * Typed frontend route paths.
 *
 * These are *frontend* routes only. They are not API endpoints and imply nothing
 * about the backend contract.
 *
 * Rule: never hard-code a route string in a component. Import from here.
 */
export const paths = {
  /** Signed-in landing route. Redirects to the task list. */
  root: '/',

  /* ------------------------------------------------------------------ auth */
  login: '/login',
  forgotPassword: '/forgot-password',
  forgotPasswordVerifyOtp: '/forgot-password/verify-otp',
  resetPassword: '/reset-password',

  /* ----------------------------------------------------------------- tasks */
  /** The employee's work list. Accepts an optional `?type=` filter. */
  tasks: '/tasks',
  taskDetail: (taskId: string) => `/tasks/${taskId}`,

  /* --------------------------------------------------------------- profile */
  /** The employee's own account screen. */
  profile: '/profile',

  /* ----------------------------------------------------------- inspections */
  /**
   * Record or read one item's pre-delivery inspection.
   *
   * Keyed by order and item rather than by task, because that is what the endpoint
   * takes — a task is not addressable in the inspection API.
   */
  itemInspection: (orderId: string, itemId: string) =>
    `/orders/${orderId}/items/${itemId}/inspection`,
  inspectionDetail: (inspectionId: string) => `/inspections/${inspectionId}`,

  /* -------------------------------------------------------------- workflow */
  /**
   * The outbound screen for one ORDER: inspection progress, dispatch and handover.
   * Order-level because both commands act on the whole order, not on one item.
   */
  orderDelivery: (orderId: string) => `/orders/${orderId}/delivery`,
  /**
   * The return screen for one return-pickup TASK: pickup, company arrival and
   * insurance settlement. Task-level because each of those names a single unit.
   */
  returnFlow: (taskId: string) => `/tasks/${taskId}/return`,

  /* ---------------------------------------------------------------- visits */
  /**
   * A technician's visit for one ORDER. There is no visit list, so this is reached from
   * the "visit assigned" notification, which carries the order id.
   */
  visit: (orderId: string) => `/orders/${orderId}/visit`,
} as const
