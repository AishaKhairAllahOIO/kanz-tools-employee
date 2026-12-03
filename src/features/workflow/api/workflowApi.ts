import { apiClient } from '@/shared/api/client'
import type { SuccessEnvelope } from '@/shared/types/api'

import type {
  CompanyArrivalRequest,
  DispatchOrderRequest,
  HandoverOrderRequest,
  InsuranceSettlement,
  OutboundCommandResult,
  ReturnPickupRequest,
  ReturnUnitEvidence,
  SettleInsuranceRequest,
} from '../types'

/**
 * Workflow endpoint functions — the real implementation.
 *
 * Every one of these is a state change that cannot be undone from this app, and every
 * one is scoped server-side to the signed-in employee: the service resolves an active
 * employee profile from the token and refuses an order or task that is not assigned
 * to it. Nothing imports this file directly except `api/index.ts`.
 */

const WORKFLOW_PATHS = {
  dispatch: (orderId: string) => `/delivery/orders/${orderId}/dispatch`,
  handover: (orderId: string) => `/delivery/orders/${orderId}/handover`,
  returnPickup: (taskId: string) => `/delivery/tasks/${taskId}/return-pickup`,
  companyArrival: (taskId: string) => `/delivery/tasks/${taskId}/company-arrival`,
  settleInsurance: (orderId: string, orderItemId: string) =>
    `/orders/${orderId}/items/${orderItemId}/insurance/settle`,
} as const

/**
 * `PATCH /delivery/orders/{orderId}/dispatch`.
 *
 * Moves the order ASSIGNED -> SENT and its outbound tasks to IN_PROGRESS, in one
 * transaction. 409 PRE_DELIVERY_INSPECTION_REQUIRED if any item is uninspected.
 */
export async function dispatchOrder(
  orderId: string,
  payload: DispatchOrderRequest,
): Promise<OutboundCommandResult> {
  const { data } = await apiClient.patch<SuccessEnvelope<OutboundCommandResult>>(
    WORKFLOW_PATHS.dispatch(orderId),
    payload,
  )
  return data.data
}

/**
 * `PATCH /delivery/orders/{orderId}/handover`.
 *
 * Moves the order SENT -> RECEIVED and its outbound tasks to COMPLETED. For a cash
 * order the amount must equal the order total exactly, or 409
 * FULL_CASH_COLLECTION_REQUIRED.
 */
export async function handoverOrder(
  orderId: string,
  payload: HandoverOrderRequest,
): Promise<OutboundCommandResult> {
  const { data } = await apiClient.patch<SuccessEnvelope<OutboundCommandResult>>(
    WORKFLOW_PATHS.handover(orderId),
    payload,
  )
  return data.data
}

/**
 * `PATCH /delivery/tasks/{taskId}/return-pickup`.
 *
 * A PICKED_UP outcome creates the RETURN inspection inside this same call and moves
 * the task to IN_PROGRESS. A MISSING outcome records the event and leaves the task
 * ASSIGNED — there is no way to correct it afterwards.
 */
export async function returnPickup(
  taskId: string,
  payload: ReturnPickupRequest,
): Promise<ReturnUnitEvidence> {
  const { data } = await apiClient.patch<SuccessEnvelope<ReturnUnitEvidence>>(
    WORKFLOW_PATHS.returnPickup(taskId),
    payload,
  )
  return data.data
}

/** `PATCH /delivery/tasks/{taskId}/company-arrival`. Moves the task to COMPLETED. */
export async function companyArrival(
  taskId: string,
  payload: CompanyArrivalRequest,
): Promise<ReturnUnitEvidence> {
  const { data } = await apiClient.patch<SuccessEnvelope<ReturnUnitEvidence>>(
    WORKFLOW_PATHS.companyArrival(taskId),
    payload,
  )
  return data.data
}

/**
 * `POST /orders/{orderId}/items/{orderItemId}/insurance/settle`. Returns 200.
 *
 * Idempotent through the REQUIRED `Idempotency-Key` header: the same key with the same
 * body replays the stored result instead of settling twice, and the same key with a
 * different body is 409 IDEMPOTENCY_KEY_REUSED. A failed attempt stores nothing, so a
 * key survives being retried after an error.
 */
export async function settleInsurance(
  orderId: string,
  orderItemId: string,
  payload: SettleInsuranceRequest,
  idempotencyKey: string,
): Promise<InsuranceSettlement> {
  const { data } = await apiClient.post<SuccessEnvelope<InsuranceSettlement>>(
    WORKFLOW_PATHS.settleInsurance(orderId, orderItemId),
    payload,
    { headers: { 'Idempotency-Key': idempotencyKey } },
  )
  return data.data
}
