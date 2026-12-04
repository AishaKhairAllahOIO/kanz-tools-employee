import { BoxIcon, ReturnIcon } from '@/shared/components/Icons'

import { formatRelativeTime } from '../lib/formatRelativeTime'
import { getNotificationContent } from '../lib/notificationContent'
import type { AppNotification } from '../types'

/**
 * One row in the notifications panel.
 *
 * Layout, start to end: a type icon tile, then the title with the time beside it and
 * the body underneath. Unread state is shown three ways so it never rests on colour
 * alone: a tinted row, a solid accent bar on the leading edge, and a bold title — plus
 * `sr-only` text for screen readers.
 */
interface NotificationItemProps {
  notification: AppNotification
  onSelect: (notification: AppNotification) => void
}

function TypeIcon({ type }: { type: string | null }) {
  if (type === 'RETURN_ASSIGNED') {
    return (
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
        <ReturnIcon className="size-5" />
      </span>
    )
  }

  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
      <BoxIcon className="size-5" />
    </span>
  )
}

export function NotificationItem({ notification, onSelect }: NotificationItemProps) {
  const { title, body } = getNotificationContent(notification)
  const unread = !notification.isRead

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(notification)}
        className={[
          'flex w-full items-start gap-3 border-s-[3px] px-4 py-3.5 text-start transition-colors',
          'hover:bg-surface focus-visible:bg-surface focus-visible:outline-none',
          unread ? 'border-primary bg-primary-soft/40' : 'border-transparent bg-white',
        ].join(' ')}
      >
        <TypeIcon type={notification.notificationType} />

        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-3">
            <span
              className={[
                'text-sm leading-snug text-secondary',
                unread ? 'font-bold' : 'font-medium',
              ].join(' ')}
            >
              {unread ? <span className="sr-only">غير مقروء: </span> : null}
              {title}
            </span>

            <time
              dateTime={notification.createdAt}
              className="mt-0.5 shrink-0 text-[11px] text-muted"
            >
              {formatRelativeTime(notification.createdAt)}
            </time>
          </span>

          {body ? (
            <span className="mt-1 block text-xs leading-relaxed text-muted">{body}</span>
          ) : null}
        </span>
      </button>
    </li>
  )
}
