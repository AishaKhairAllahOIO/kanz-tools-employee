import type { ConditionInspection } from '../types'

/**
 * Inspection fixtures.
 *
 * Deliberately sparse, and aligned with the task fixtures so the two features tell
 * one consistent story:
 *
 *   order A (aaaaaaaa…)  two items, both ASSIGNED, NO inspections
 *                        -> the form is reachable and empty, which is the main path
 *   order B (bbbbbbbb…)  already dispatched, so its items carry PRE_DELIVERY reports
 *                        -> the "already inspected" read-only branch
 *   order E (eeeeeeee…)  a return in progress, carrying a RETURN report
 *                        -> the insurance decision and pickup task fields
 *
 * `evidence` is empty everywhere because the backend has no upload endpoint; an
 * inspection created through this app can never have any.
 */

const EMPLOYEE_ID = 'e1000000-0000-4000-8000-000000000004'
const ACTOR_USER_ID = 'ced7241b-023d-4b98-914e-1abf4b501004'

export const MOCK_INSPECTIONS: ConditionInspection[] = [
  {
    id: '9a000000-0000-4000-8000-000000000001',
    orderId: 'bbbbbbbb-0000-4000-8000-00000000000b',
    orderItemId: '22222222-1000-4000-8000-000000000002',
    unitId: '22222222-2000-4000-8000-000000000002',
    employeeId: EMPLOYEE_ID,
    actorUserId: ACTOR_USER_ID,
    stage: 'PRE_DELIVERY',
    conditionGrade: 'FAIR',
    damageFindings: ['خدش سطحي على الغطاء الخلفي'],
    missingComponents: [],
    conditionDescription: 'تعمل بشكل طبيعي، آثار استعمال واضحة على الهيكل.',
    notes: null,
    pickupTaskId: null,
    insuranceDecision: null,
    inspectedAt: '2026-12-02T09:05:00.000Z',
    createdAt: '2026-12-02T09:05:00.000Z',
    evidence: [],
  },
  {
    id: '9a000000-0000-4000-8000-000000000002',
    orderId: 'bbbbbbbb-0000-4000-8000-00000000000b',
    orderItemId: '22222222-1000-4000-8000-000000000003',
    unitId: '22222222-2000-4000-8000-000000000003',
    employeeId: EMPLOYEE_ID,
    actorUserId: ACTOR_USER_ID,
    stage: 'PRE_DELIVERY',
    conditionGrade: 'GOOD',
    damageFindings: [],
    missingComponents: [],
    conditionDescription: null,
    notes: null,
    pickupTaskId: null,
    insuranceDecision: null,
    inspectedAt: '2026-12-02T09:07:00.000Z',
    createdAt: '2026-12-02T09:07:00.000Z',
    evidence: [],
  },
  {
    id: '9a000000-0000-4000-8000-000000000003',
    orderId: 'eeeeeeee-0000-4000-8000-00000000000e',
    orderItemId: '55555555-1000-4000-8000-000000000001',
    unitId: '55555555-2000-4000-8000-000000000001',
    employeeId: EMPLOYEE_ID,
    actorUserId: ACTOR_USER_ID,
    stage: 'RETURN',
    conditionGrade: 'DAMAGED',
    damageFindings: ['كسر في مقبض التشغيل', 'سلك الكهرباء مقطوع جزئياً'],
    missingComponents: ['المفتاح السداسي'],
    conditionDescription: 'الجهاز لا يقلع. يحتاج صيانة قبل إعادة التأجير.',
    notes: 'العميل أفاد بسقوط الجهاز أثناء الاستخدام.',
    pickupTaskId: '55555555-0000-4000-8000-000000000001',
    insuranceDecision: 'NOT_GOOD',
    inspectedAt: '2026-12-01T16:35:00.000Z',
    createdAt: '2026-12-01T16:35:00.000Z',
    evidence: [],
  },
]

/** Orders the mock employee has a task on. Anything else answers 404, as the API does. */
export const MOCK_SCOPED_ORDER_IDS = new Set([
  'aaaaaaaa-0000-4000-8000-00000000000a',
  'bbbbbbbb-0000-4000-8000-00000000000b',
  'cccccccc-0000-4000-8000-00000000000c',
  'dddddddd-0000-4000-8000-00000000000d',
  'eeeeeeee-0000-4000-8000-00000000000e',
  'ffffffff-0000-4000-8000-00000000000f',
])

/**
 * Items whose pre-delivery custody window is open.
 *
 * The real service requires order ASSIGNED, task ASSIGNED and not started, and the
 * unit received into company custody. The mock cannot model unit custody, so it
 * lists the items that satisfy it — order A's two, matching the task fixtures.
 */
export const MOCK_INSPECTABLE_ITEM_IDS = new Set([
  '11111111-1000-4000-8000-000000000001',
  '11111111-1000-4000-8000-000000000002',
])

export const MOCK_EMPLOYEE_ID = EMPLOYEE_ID
export const MOCK_ACTOR_USER_ID = ACTOR_USER_ID
