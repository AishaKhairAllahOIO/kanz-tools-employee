/**
 * Types for the notifications feature.
 *
 * Mirrors the backend's `NotificationEntity` (returned as-is by `GET /notifications`)
 * and the page shape `{ items, nextCursor, unreadCount }`.
 *
 * `title` and `body` are English strings written by the server. The app does not show
 * them for the types it knows — it shows Arabic copy chosen from `notificationType`
 * (see `lib/notificationContent.ts`) — and falls back to them for any type it does not.
 */

export interface AppNotification {
  id: string
  userId: string
  title: string
  body: string | null
  /** e.g. `ORDER_ASSIGNED`, `RETURN_ASSIGNED`. Free-form on the server. */
  notificationType: string | null
  /** What `referenceId` points at, e.g. `order`. */
  referenceType: string | null
  referenceId: string | null
  isRead: boolean
  readAt: string | null
  createdAt: string
}

/** `GET /notifications`: a cursor page plus the unread total across ALL pages. */
export interface NotificationsPage {
  items: AppNotification[]
  nextCursor: string | null
  unreadCount: number
}

export interface ListNotificationsParams {
  cursor?: string
  pageSize?: number
}

/** `PATCH /notifications/read-all`. */
export interface MarkAllReadResult {
  updated: boolean
}
