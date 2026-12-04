import type { AppNotification } from '../types'

/**
 * Seed notifications for mock mode, shaped like the backend's rows.
 *
 * The order ids match orders in the tasks mock, so tapping one opens a real screen.
 * Timestamps are relative to "now" so the relative-time labels look natural.
 */
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

export function createSeedNotifications(userId: string): AppNotification[] {
  return [
    {
      id: 'f0000000-0000-4000-8000-000000000001',
      userId,
      title: 'Delivery assigned',
      body: 'A delivery was assigned to you.',
      notificationType: 'ORDER_ASSIGNED',
      referenceType: 'order',
      referenceId: 'aaaaaaaa-0000-4000-8000-00000000000a',
      isRead: false,
      readAt: null,
      createdAt: minutesAgo(4),
    },
    {
      id: 'f0000000-0000-4000-8000-000000000002',
      userId,
      title: 'Return assigned',
      body: 'A return pickup was assigned to you.',
      notificationType: 'RETURN_ASSIGNED',
      referenceType: 'order',
      referenceId: 'bbbbbbbb-0000-4000-8000-00000000000b',
      isRead: false,
      readAt: null,
      createdAt: minutesAgo(95),
    },
    {
      id: 'f0000000-0000-4000-8000-000000000003',
      userId,
      title: 'Delivery assigned',
      body: 'A delivery was assigned to you.',
      notificationType: 'ORDER_ASSIGNED',
      referenceType: 'order',
      referenceId: 'cccccccc-0000-4000-8000-00000000000c',
      isRead: true,
      readAt: minutesAgo(1300),
      createdAt: minutesAgo(1500),
    },
  ]
}
