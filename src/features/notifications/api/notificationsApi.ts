import { apiClient } from '@/shared/api/client'
import type { SuccessEnvelope } from '@/shared/types/api'

import type {
  AppNotification,
  ListNotificationsParams,
  MarkAllReadResult,
  NotificationsPage,
} from '../types'

/**
 * Notification endpoint functions — the real implementation.
 *
 * All three are scoped to the signed-in user server-side (the controller passes
 * `user.sub`), so no user id is ever sent and another user's rows cannot be read.
 *
 * Device tokens (`POST/DELETE /notifications/device-tokens`) register this browser for
 * push. The server moves a token to whoever registers it last, so a shared phone never
 * delivers one employee's tasks to another.
 *
 * Nothing imports this file directly except `api/index.ts`.
 */

const NOTIFICATION_PATHS = {
  list: '/notifications',
  readAll: '/notifications/read-all',
  read: (notificationId: string) => `/notifications/${notificationId}/read`,
  deviceTokens: '/notifications/device-tokens',
} as const

/**
 * `GET /notifications`. Newest first, cursor-paginated.
 *
 * `unreadCount` counts every unread row for the user, not just this page, so the
 * badge stays right while only the first page is loaded.
 */
export async function listNotifications(
  params: ListNotificationsParams = {},
): Promise<NotificationsPage> {
  const { data } = await apiClient.get<SuccessEnvelope<NotificationsPage>>(
    NOTIFICATION_PATHS.list,
    {
      params: {
        ...(params.cursor ? { cursor: params.cursor } : {}),
        ...(params.pageSize ? { pageSize: params.pageSize } : {}),
      },
    },
  )
  return data.data
}

/**
 * `PATCH /notifications/{notificationId}/read`.
 *
 * Idempotent: marking an already-read notification returns it unchanged. 404
 * `NOTIFICATION_NOT_FOUND` if it does not exist or is not the caller's.
 */
export async function markNotificationRead(notificationId: string): Promise<AppNotification> {
  const { data } = await apiClient.patch<SuccessEnvelope<AppNotification>>(
    NOTIFICATION_PATHS.read(notificationId),
  )
  return data.data
}

/** `PATCH /notifications/read-all`. */
export async function markAllNotificationsRead(): Promise<MarkAllReadResult> {
  const { data } = await apiClient.patch<SuccessEnvelope<MarkAllReadResult>>(
    NOTIFICATION_PATHS.readAll,
  )
  return data.data
}

/** `POST /notifications/device-tokens`. Idempotent; body `{ token }` (20-512 chars). */
export async function registerDeviceToken(token: string): Promise<void> {
  await apiClient.post(NOTIFICATION_PATHS.deviceTokens, { token })
}

/** `DELETE /notifications/device-tokens`. Called on sign-out so the device stops receiving. */
export async function unregisterDeviceToken(token: string): Promise<void> {
  await apiClient.delete(NOTIFICATION_PATHS.deviceTokens, { data: { token } })
}
