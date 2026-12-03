import { apiClient } from '@/shared/api/client'
import type { SuccessEnvelope } from '@/shared/types/api'

import type { ConditionInspection, CreateInspectionRequest } from '../types'

/**
 * Condition-inspection endpoint functions — the real implementation.
 *
 * All three are scoped server-side to the signed-in employee: the service resolves
 * an active employee profile from the token and only returns reports on items whose
 * task is assigned to them, matching stage to task type.
 *
 * Nothing imports this file directly except `api/index.ts`.
 */

const INSPECTION_PATHS = {
  forItem: (orderId: string, orderItemId: string) =>
    `/orders/${orderId}/items/${orderItemId}/condition-inspections`,
  forOrder: (orderId: string) => `/orders/${orderId}/condition-inspections`,
  detail: (inspectionId: string) => `/condition-inspections/${inspectionId}`,
} as const

/**
 * `POST /orders/{orderId}/items/{orderItemId}/condition-inspections`. Returns 201.
 *
 * One inspection per item per stage: a second attempt is 409
 * CONDITION_REPORT_ALREADY_EXISTS. There is no update and no delete endpoint, so
 * this is a one-shot write — the UI confirms before sending.
 *
 * It is also only accepted in a narrow window: order ASSIGNED, task ASSIGNED and not
 * started, unit received into company custody. Outside it, 409
 * PRE_DELIVERY_CUSTODY_REQUIRED.
 */
export async function createInspection(
  orderId: string,
  orderItemId: string,
  payload: CreateInspectionRequest,
): Promise<ConditionInspection> {
  const { data } = await apiClient.post<SuccessEnvelope<ConditionInspection>>(
    INSPECTION_PATHS.forItem(orderId, orderItemId),
    payload,
  )
  return data.data
}

/**
 * `GET /orders/{orderId}/condition-inspections`.
 *
 * Every inspection on the order that this employee is allowed to see, both stages,
 * ordered by `inspectedAt`. An order the employee has no task on answers 404, so a
 * successful empty array means "assigned, nothing inspected yet".
 */
export async function listOrderInspections(orderId: string): Promise<ConditionInspection[]> {
  const { data } = await apiClient.get<SuccessEnvelope<ConditionInspection[]>>(
    INSPECTION_PATHS.forOrder(orderId),
  )
  return data.data
}

/**
 * `GET /condition-inspections/{inspectionId}`.
 *
 * Not present in `Kanz-Employee-Endpoints.yaml`; it exists on the controller and is
 * open to the same employee scope as the list.
 */
export async function getInspection(inspectionId: string): Promise<ConditionInspection> {
  const { data } = await apiClient.get<SuccessEnvelope<ConditionInspection>>(
    INSPECTION_PATHS.detail(inspectionId),
  )
  return data.data
}
