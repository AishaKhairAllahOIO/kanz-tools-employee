import { useSessionStore } from '@/shared/stores/sessionStore'

import type {
  AppNotification,
  ListNotificationsParams,
  MarkAllReadResult,
  NotificationsPage,
} from '../types'

import { createSeedNotifications } from './data'

/**
 * In-memory stand-in for the notifications endpoints. Same signatures as
 * `api/notificationsApi.ts` — `api/index.ts` enforces that with `typeof`.
 *
 * Rows are kept per user, so signing in as someone else shows their own list, the way
 * the server scopes it. Nothing persists past a reload.
 */

function delay(): Promise<void> {
  const ms = 150 + Math.random() * 250
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const stores = new Map<string, AppNotification[]>()

function currentUserId(): string {
  return useSessionStore.getState().claims?.sub ?? ''
}

function rows(): AppNotification[] {
  const userId = currentUserId()
  let list = stores.get(userId)
  if (!list) {
    list = createSeedNotifications(userId)
    stores.set(userId, list)
  }
  return list
}

export async function listNotifications(
  params: ListNotificationsParams = {},
): Promise<NotificationsPage> {
  void params // The seed is a single page, so the cursor is never needed.
  await delay()

  const list = [...rows()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return {
    items: list,
    nextCursor: null,
    unreadCount: list.filter((item) => !item.isRead).length,
  }
}

export async function markNotificationRead(notificationId: string): Promise<AppNotification> {
  await delay()

  const item = rows().find((row) => row.id === notificationId)
  if (!item) throw new Error('NOTIFICATION_NOT_FOUND')
  if (!item.isRead) {
    item.isRead = true
    item.readAt = new Date().toISOString()
  }
  return { ...item }
}

export async function markAllNotificationsRead(): Promise<MarkAllReadResult> {
  await delay()

  const now = new Date().toISOString()
  for (const item of rows()) {
    if (!item.isRead) {
      item.isRead = true
      item.readAt = now
    }
  }
  return { updated: true }
}

/** Push is never wired in mock mode; these exist only to keep the two APIs identical. */
export async function registerDeviceToken(token: string): Promise<void> {
  void token
  await delay()
}

export async function unregisterDeviceToken(token: string): Promise<void> {
  void token
  await delay()
}
