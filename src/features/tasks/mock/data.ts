import type { DeliveryAddressSnapshot, DeliveryTask } from '../types'

/** Product names for the fixtures, picked by the unit id's last digit. */
const MOCK_UNIT_TITLES = ['مثقاب كهربائي', 'منشار دائري', 'سقالة معدنية', 'ضاغط هواء', 'آلة لحام']

/** Orders paid in cash, and what is left to collect on each. The rest are paid online. */
const MOCK_CASH_DUE: Record<string, string> = {
  'aaaaaaaa-0000-4000-8000-00000000000a': '145.05',
  'dddddddd-0000-4000-8000-00000000000d': '80.00',
}

/**
 * Task fixtures.
 *
 * Shaped to exercise the cases the list and detail screens have to handle, not just
 * the happy one:
 *
 *   order A  two outbound tasks, both ASSIGNED    -> grouping, and "ready to dispatch"
 *   order B  three outbound: two COMPLETED, one IN_PROGRESS
 *                                                 -> the group shows the LEAST
 *                                                    advanced status, not the most
 *   order C  one outbound, COMPLETED              -> finished work, read-only
 *   order D  one return pickup, ASSIGNED          -> returns are never grouped
 *   order E  one return pickup, IN_PROGRESS       -> awaiting company arrival
 *   order F  one outbound, CANCELLED              -> cancelled work still lists
 *
 * Ids are stable and valid v4 UUIDs so a detail URL can be opened directly and the
 * backend's `ParseUUIDPipe` would accept the same value.
 *
 * `createdAt` descends down the array, matching the API's `ORDER BY created_at DESC`.
 */

const DAMASCUS_ADDRESS: DeliveryAddressSnapshot = {
  id: 'a0000000-0000-4000-8000-000000000001',
  label: 'المنزل',
  recipientName: 'سامر الحلبي',
  recipientPhone: '+963933111222',
  country: 'SY',
  city: 'دمشق',
  area: 'المزة',
  street: 'شارع الجلاء',
  building: 'بناء ٧',
  floor: '3',
  apartment: '12',
  latitude: '33.5102',
  longitude: '36.2913',
  additionalDirections: 'بجانب صيدلية النور، الباب الأزرق.',
}

const ALEPPO_ADDRESS: DeliveryAddressSnapshot = {
  id: 'a0000000-0000-4000-8000-000000000002',
  label: 'الورشة',
  recipientName: 'ليلى منصور',
  recipientPhone: '+963944555666',
  country: 'SY',
  city: 'حلب',
  area: 'السليمانية',
  street: null,
  building: 'بناء ٢١',
  floor: null,
  apartment: null,
  latitude: null,
  longitude: null,
  additionalDirections: null,
}

/** An order line with no snapshot — the detail screen must cope with null. */
const NO_ADDRESS = null

export const MOCK_EMPLOYEE_ID = 'e1000000-0000-4000-8000-000000000004'
const ASSIGNED_BY = 'ced7241b-023d-4b98-914e-1abf4b501002'

interface MockTaskSeed extends DeliveryTask {
  deliveryAddressSnapshot: DeliveryAddressSnapshot | null
}

function task(
  seed: Omit<
    MockTaskSeed,
    'assignedEmployeeId' | 'assignedBy' | 'amountDue' | 'paymentMethod' | 'paymentStatus' | 'orderNumber' | 'unitTitle'
  >,
): MockTaskSeed {
  const cashDue = MOCK_CASH_DUE[seed.orderId]

  return {
    ...seed,
    assignedEmployeeId: MOCK_EMPLOYEE_ID,
    assignedBy: ASSIGNED_BY,
    amountDue: cashDue ?? '0',
    paymentMethod: cashDue ? 'CASH' : 'ONLINE_MOCK',
    paymentStatus: cashDue ? 'PENDING' : 'PAID',
    orderNumber: seed.orderId,
    unitTitle: MOCK_UNIT_TITLES[Number.parseInt(seed.unitId.slice(-1), 16) % MOCK_UNIT_TITLES.length] ?? null,
  }
}

export const MOCK_TASKS: MockTaskSeed[] = [
  // Order A — two items, both waiting to go out.
  task({
    id: '11111111-0000-4000-8000-000000000001',
    orderId: 'aaaaaaaa-0000-4000-8000-00000000000a',
    orderItemId: '11111111-1000-4000-8000-000000000001',
    unitId: '11111111-2000-4000-8000-000000000001',
    taskType: 'DELIVERY_TO_CLIENT',
    status: 'ASSIGNED',
    assignedAt: '2026-12-02T07:30:00.000Z',
    scheduledAt: '2026-12-03T08:00:00.000Z',
    startedAt: null,
    completedAt: null,
    createdAt: '2026-12-02T07:00:00.000Z',
    deliveryAddressSnapshot: DAMASCUS_ADDRESS,
  }),
  task({
    id: '11111111-0000-4000-8000-000000000002',
    orderId: 'aaaaaaaa-0000-4000-8000-00000000000a',
    orderItemId: '11111111-1000-4000-8000-000000000002',
    unitId: '11111111-2000-4000-8000-000000000002',
    taskType: 'DELIVERY_TO_CLIENT',
    status: 'ASSIGNED',
    assignedAt: '2026-12-02T07:30:00.000Z',
    scheduledAt: '2026-12-03T08:00:00.000Z',
    startedAt: null,
    completedAt: null,
    createdAt: '2026-12-02T06:59:00.000Z',
    deliveryAddressSnapshot: DAMASCUS_ADDRESS,
  }),

  // Order D — a return pickup waiting to be collected.
  task({
    id: '44444444-0000-4000-8000-000000000001',
    orderId: 'dddddddd-0000-4000-8000-00000000000d',
    orderItemId: '44444444-1000-4000-8000-000000000001',
    unitId: '44444444-2000-4000-8000-000000000001',
    taskType: 'RETURN_PICKUP',
    status: 'ASSIGNED',
    assignedAt: '2026-12-01T12:00:00.000Z',
    scheduledAt: '2026-12-03T14:00:00.000Z',
    startedAt: null,
    completedAt: null,
    createdAt: '2026-12-01T11:00:00.000Z',
    deliveryAddressSnapshot: ALEPPO_ADDRESS,
  }),

  // Order B — part-finished: the group must still read IN_PROGRESS.
  task({
    id: '22222222-0000-4000-8000-000000000001',
    orderId: 'bbbbbbbb-0000-4000-8000-00000000000b',
    orderItemId: '22222222-1000-4000-8000-000000000001',
    unitId: '22222222-2000-4000-8000-000000000001',
    taskType: 'DELIVERY_TO_CLIENT',
    status: 'IN_PROGRESS',
    assignedAt: '2026-11-30T09:00:00.000Z',
    scheduledAt: '2026-12-02T09:00:00.000Z',
    startedAt: '2026-12-02T09:12:00.000Z',
    completedAt: null,
    createdAt: '2026-11-30T08:30:00.000Z',
    deliveryAddressSnapshot: ALEPPO_ADDRESS,
  }),
  task({
    id: '22222222-0000-4000-8000-000000000002',
    orderId: 'bbbbbbbb-0000-4000-8000-00000000000b',
    orderItemId: '22222222-1000-4000-8000-000000000002',
    unitId: '22222222-2000-4000-8000-000000000002',
    taskType: 'DELIVERY_TO_CLIENT',
    status: 'COMPLETED',
    assignedAt: '2026-11-30T09:00:00.000Z',
    scheduledAt: '2026-12-02T09:00:00.000Z',
    startedAt: '2026-12-02T09:12:00.000Z',
    completedAt: '2026-12-02T10:40:00.000Z',
    createdAt: '2026-11-30T08:29:00.000Z',
    deliveryAddressSnapshot: ALEPPO_ADDRESS,
  }),
  task({
    id: '22222222-0000-4000-8000-000000000003',
    orderId: 'bbbbbbbb-0000-4000-8000-00000000000b',
    orderItemId: '22222222-1000-4000-8000-000000000003',
    unitId: '22222222-2000-4000-8000-000000000003',
    taskType: 'DELIVERY_TO_CLIENT',
    status: 'COMPLETED',
    assignedAt: '2026-11-30T09:00:00.000Z',
    scheduledAt: '2026-12-02T09:00:00.000Z',
    startedAt: '2026-12-02T09:12:00.000Z',
    completedAt: '2026-12-02T10:41:00.000Z',
    createdAt: '2026-11-30T08:28:00.000Z',
    deliveryAddressSnapshot: ALEPPO_ADDRESS,
  }),

  // Order E — picked up, on the way back to the depot.
  task({
    id: '55555555-0000-4000-8000-000000000001',
    orderId: 'eeeeeeee-0000-4000-8000-00000000000e',
    orderItemId: '55555555-1000-4000-8000-000000000001',
    unitId: '55555555-2000-4000-8000-000000000001',
    taskType: 'RETURN_PICKUP',
    status: 'IN_PROGRESS',
    assignedAt: '2026-11-29T10:00:00.000Z',
    scheduledAt: '2026-12-01T16:00:00.000Z',
    startedAt: '2026-12-01T16:20:00.000Z',
    completedAt: null,
    createdAt: '2026-11-29T09:00:00.000Z',
    deliveryAddressSnapshot: NO_ADDRESS,
  }),

  // Order C — done.
  task({
    id: '33333333-0000-4000-8000-000000000001',
    orderId: 'cccccccc-0000-4000-8000-00000000000c',
    orderItemId: '33333333-1000-4000-8000-000000000001',
    unitId: '33333333-2000-4000-8000-000000000001',
    taskType: 'DELIVERY_TO_CLIENT',
    status: 'COMPLETED',
    assignedAt: '2026-11-25T08:00:00.000Z',
    scheduledAt: '2026-11-26T08:00:00.000Z',
    startedAt: '2026-11-26T08:15:00.000Z',
    completedAt: '2026-11-26T09:30:00.000Z',
    createdAt: '2026-11-25T07:00:00.000Z',
    deliveryAddressSnapshot: DAMASCUS_ADDRESS,
  }),

  // Order F — cancelled, still visible in history.
  task({
    id: '66666666-0000-4000-8000-000000000001',
    orderId: 'ffffffff-0000-4000-8000-00000000000f',
    orderItemId: '66666666-1000-4000-8000-000000000001',
    unitId: '66666666-2000-4000-8000-000000000001',
    taskType: 'DELIVERY_TO_CLIENT',
    status: 'CANCELLED',
    assignedAt: '2026-11-20T08:00:00.000Z',
    scheduledAt: null,
    startedAt: null,
    completedAt: null,
    createdAt: '2026-11-20T07:00:00.000Z',
    deliveryAddressSnapshot: DAMASCUS_ADDRESS,
  }),
]
