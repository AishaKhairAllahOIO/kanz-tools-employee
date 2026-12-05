import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { getErrorMessage } from '@/shared/api/errors'
import { BellIcon, CheckAllIcon } from '@/shared/components/Icons'
import { useDismissable } from '@/shared/lib/useDismissable'

import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '../hooks/useNotifications'
import { usePush } from '../hooks/usePush'
import { getNotificationPath } from '../lib/notificationContent'
import type { AppNotification } from '../types'

import { NotificationItem } from './NotificationItem'
import { PushPrompt } from './PushPrompt'

/**
 * The bell in the app bar: an unread badge and a panel with the employee's list.
 *
 * The badge number comes from the server's `unreadCount`, so it stays correct even
 * though only the first page is loaded. The query polls (see `useNotifications`), so a
 * newly assigned task lights the badge without a reload.
 *
 * Tapping a row marks it read and, for the types the app knows, opens the screen it is
 * about. A failed mark-as-read never blocks navigation: the employee still gets to the
 * task, and the next refresh corrects the badge.
 *
 * On a phone the panel is pinned to the screen edges instead of hanging off the bell,
 * because the bell sits too far from the edge for a fixed-width popover to fit.
 */
export function NotificationsButton() {
  const [isOpen, setIsOpen] = useState(false)
  const close = useCallback(() => setIsOpen(false), [])
  const containerRef = useDismissable<HTMLDivElement>(isOpen, close)
  const navigate = useNavigate()

  const notifications = useNotifications()
  const markRead = useMarkNotificationRead()
  const markAllRead = useMarkAllNotificationsRead()
  const push = usePush()

  const items = notifications.data?.items ?? []
  const unreadCount = notifications.data?.unreadCount ?? 0
  const badge = unreadCount > 9 ? '9+' : String(unreadCount)

  const handleSelect = (notification: AppNotification) => {
    if (!notification.isRead) markRead.mutate(notification.id)

    const target = getNotificationPath(notification)
    if (target) {
      close()
      void navigate(target)
    }
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={unreadCount > 0 ? `الإشعارات، ${unreadCount} غير مقروء` : 'الإشعارات'}
        className="relative flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
      >
        <BellIcon className="size-5" />

        {unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold leading-none text-white ring-2 ring-header"
          >
            {badge}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <div
          role="dialog"
          aria-label="الإشعارات"
          className="fixed inset-x-3 top-[4.5rem] z-20 flex max-h-[min(32rem,calc(100dvh-6rem))] flex-col overflow-hidden rounded-xl border border-border-strong bg-card shadow-xl shadow-header/15 sm:absolute sm:inset-x-auto sm:end-0 sm:top-full sm:mt-3 sm:w-[22rem]"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <h2 className="text-base font-bold text-secondary">الإشعارات</h2>

            {unreadCount > 0 ? (
              <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-white">
                {unreadCount} جديد
              </span>
            ) : null}
          </div>

          <PushPrompt push={push} />

          <div className="min-h-0 flex-1 overflow-y-auto">
            {notifications.isPending ? (
              <p role="status" className="p-6 text-center text-sm text-muted">
                جارٍ تحميل الإشعارات…
              </p>
            ) : null}

            {notifications.isError ? (
              <div role="alert" className="p-6 text-center">
                <p className="text-sm text-muted">{getErrorMessage(notifications.error)}</p>
                <button
                  type="button"
                  onClick={() => {
                    void notifications.refetch()
                  }}
                  className="mt-2 min-h-9 text-sm font-semibold text-primary hover:underline"
                >
                  إعادة المحاولة
                </button>
              </div>
            ) : null}

            {!notifications.isPending && !notifications.isError && items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-surface-soft text-muted">
                  <BellIcon className="size-6" />
                </span>
                <p className="text-sm font-semibold text-secondary">لا توجد إشعارات</p>
                <p className="text-xs text-muted">ستظهر هنا تنبيهات مهامك الجديدة.</p>
              </div>
            ) : null}

            {items.length > 0 ? (
              <ul className="divide-y divide-border">
                {items.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onSelect={handleSelect}
                  />
                ))}
              </ul>
            ) : null}

            {notifications.hasNextPage ? (
              <button
                type="button"
                onClick={() => {
                  void notifications.fetchNextPage()
                }}
                disabled={notifications.isFetchingNextPage}
                className="min-h-11 w-full border-t border-border text-sm font-semibold text-secondary hover:bg-surface disabled:cursor-not-allowed disabled:text-muted"
              >
                {notifications.isFetchingNextPage ? 'جارٍ التحميل…' : 'تحميل المزيد'}
              </button>
            ) : null}
          </div>

          {items.length > 0 ? (
            <div className="border-t border-border bg-surface/60 p-2">
              <button
                type="button"
                onClick={() => markAllRead.mutate()}
                disabled={unreadCount === 0 || markAllRead.isPending}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-secondary transition-colors hover:bg-primary-soft hover:text-primary disabled:cursor-not-allowed disabled:text-muted disabled:hover:bg-transparent"
              >
                <CheckAllIcon className="size-4" />
                {markAllRead.isPending
                  ? 'جارٍ التحديث…'
                  : unreadCount === 0
                    ? 'كل الإشعارات مقروءة'
                    : 'تعليم الكل كمقروء'}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
