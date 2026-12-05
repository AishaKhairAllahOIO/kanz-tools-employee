import { paths } from '@/shared/config/paths'

import type { AppNotification } from '../types'

/**
 * What the app shows for a notification, and where tapping it goes.
 *
 * The server writes English `title`/`body`. For the types this app knows, Arabic copy
 * is chosen here from `notificationType` — an enum-like string the server controls, so
 * branching on it is safe, unlike branching on the English text. An unknown type falls
 * back to the server's own text and just marks the notification read.
 *
 * Only the types addressed to an EMPLOYEE are listed. The others the backend
 * creates (dispatch, payment, closure) go to the customer.
 */

interface Content {
  title: string
  body: string
}

const CONTENT: Record<string, Content> = {
  ORDER_ASSIGNED: {
    title: 'أُسند إليك طلب تسليم',
    body: 'افتح الطلب لفحص القطع وبدء التسليم.',
  },
  RETURN_ASSIGNED: {
    title: 'أُسندت إليك مهمة إرجاع',
    body: 'افتح مهام الإرجاع لاستلام القطعة من العميل.',
  },
  TECHNICIAN_ASSIGNED: {
    title: 'أُسندت إليك زيارة فنّي',
    body: 'افتح الزيارة لمعرفة الموعد والعنوان وتسجيل النتيجة.',
  },
}

export function getNotificationContent(notification: AppNotification): Content {
  const known = notification.notificationType ? CONTENT[notification.notificationType] : undefined
  if (known) return known

  return { title: notification.title, body: notification.body ?? '' }
}

/**
 * The screen a notification opens, or `null` when there is nowhere to go.
 *
 * ORDER_ASSIGNED carries the order id, which is exactly what the delivery screen needs.
 * RETURN_ASSIGNED also carries an ORDER id, but the return screen is keyed by TASK id
 * and the server does not send one, so it opens the return tasks list instead.
 */
export function getNotificationPath(notification: AppNotification): string | null {
  switch (notification.notificationType) {
    case 'ORDER_ASSIGNED':
      return notification.referenceId ? paths.orderDelivery(notification.referenceId) : paths.tasks
    case 'RETURN_ASSIGNED':
      return `${paths.tasks}?type=RETURN_PICKUP`
    // Carries the ORDER id, which is what the visit screen is keyed by.
    case 'TECHNICIAN_ASSIGNED':
      return notification.referenceId ? paths.visit(notification.referenceId) : paths.tasks
    default:
      return null
  }
}
