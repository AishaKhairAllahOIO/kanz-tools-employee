import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { InfiniteData } from '@tanstack/react-query'

import { queryKeys } from '@/shared/api/queryKeys'

import { notificationsApi } from '../api'
import type { AppNotification, MarkAllReadResult, NotificationsPage } from '../types'

/** How often the list is re-read while the tab is visible. */
const POLL_INTERVAL_MS = 30_000

export interface NotificationsView {
  items: AppNotification[]
  /** Unread rows across ALL pages, as counted by the server. */
  unreadCount: number
}

/**
 * The signed-in user's notifications.
 *
 * There is no push channel yet, so new notifications arrive by polling: every 30 s
 * while the tab is visible (React Query pauses it in a background tab) and once when
 * the employee returns to the app. The app-wide default turns focus refetching off to
 * save mobile data; this query opts back in because a stale badge is the whole point
 * of the screen.
 *
 * Keyset-paginated like the task list: the cursor is opaque and passed straight back.
 */
const toView = (data: InfiniteData<NotificationsPage, string | undefined>): NotificationsView => ({
  items: data.pages.flatMap((page) => page.items),
  // Every page repeats the same total; the first is the freshest read of it.
  unreadCount: data.pages[0]?.unreadCount ?? 0,
})

export function useNotifications() {
  return useInfiniteQuery<
    NotificationsPage,
    unknown,
    NotificationsView,
    readonly unknown[],
    string | undefined
  >({
    queryKey: queryKeys.notifications.list(),
    queryFn: ({ pageParam }) => notificationsApi.listNotifications({ cursor: pageParam }),
    initialPageParam: undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    select: toView,
    refetchInterval: POLL_INTERVAL_MS,
    refetchOnWindowFocus: true,
    staleTime: 10_000,
  })
}

/** Marks one notification read, then refreshes the list and the badge. */
export function useMarkNotificationRead() {
  const queryClient = useQueryClient()

  return useMutation<AppNotification, unknown, string>({
    mutationFn: (notificationId) => notificationsApi.markNotificationRead(notificationId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all }),
  })
}

/** Marks everything read, then refreshes the list and the badge. */
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient()

  return useMutation<MarkAllReadResult, unknown, void>({
    mutationFn: () => notificationsApi.markAllNotificationsRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all }),
  })
}
