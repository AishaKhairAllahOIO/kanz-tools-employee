import { apiClient } from '@/shared/api/client'
import type { SuccessEnvelope } from '@/shared/types/api'

import type { CompleteVisitRequest, TechnicianVisit, VisitCompletion } from '../types'

/**
 * Technician-visit endpoint functions.
 *
 * Both are scoped server-side to the signed-in employee's ACTIVE technician profile.
 * An order that is not theirs — or is not a technician order at all — answers 404
 * TECHNICIAN_VISIT_NOT_FOUND, so the two cases are indistinguishable by design.
 * Nothing imports this file directly except `api/index.ts`.
 */

const VISIT_PATHS = {
  visit: (orderId: string) => `/technician/orders/${orderId}/visit`,
  completion: (orderId: string) => `/technician/orders/${orderId}/visit/completion`,
} as const

/** `GET /technician/orders/{orderId}/visit`. */
export async function getVisit(orderId: string): Promise<TechnicianVisit> {
  const { data } = await apiClient.get<SuccessEnvelope<TechnicianVisit>>(VISIT_PATHS.visit(orderId))
  return data.data
}

/**
 * `POST /technician/orders/{orderId}/visit/completion`.
 *
 * Records the outcome once. Sending the same outcome again returns the stored one;
 * sending the other is 409 TECHNICIAN_OUTCOME_ALREADY_RECORDED.
 */
export async function completeVisit(
  orderId: string,
  payload: CompleteVisitRequest,
): Promise<VisitCompletion> {
  const { data } = await apiClient.post<SuccessEnvelope<VisitCompletion>>(
    VISIT_PATHS.completion(orderId),
    payload,
  )
  return data.data
}
