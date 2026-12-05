/**
 * Types for the technician-visit screen.
 *
 * Mirrors `GET /technician/orders/{orderId}/visit` and
 * `POST /technician/orders/{orderId}/visit/completion`. There is no list endpoint, so
 * a visit is only ever reached by its order id — from the "visit assigned" notification.
 */

export const VISIT_STATUSES = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as const
export type VisitStatus = (typeof VISIT_STATUSES)[number]

/** What the technician reports. Recorded once and never changed. */
export const VISIT_OUTCOMES = ['COMPLETED', 'UNABLE_TO_COMPLETE'] as const
export type VisitOutcome = (typeof VISIT_OUTCOMES)[number]

/** What the system decided about the visit fee after a failed visit. */
export type FeeDisposition =
  | 'NO_REFUND_DUE'
  | 'CASH_REFUND_PENDING'
  | 'ONLINE_MOCK_REFUND_PENDING'
  | 'ONLINE_MOCK_REFUNDED'

/** The customer's address for the visit. Every field can be missing. */
export interface VisitAddress {
  label: string | null
  recipientName: string | null
  recipientPhone: string | null
  country: string | null
  city: string | null
  area: string | null
  street: string | null
  building: string | null
  floor: string | null
  apartment: string | null
  latitude: string | null
  longitude: string | null
  additionalDirections: string | null
}

export interface TechnicianVisit {
  orderId: string
  startsAt: string
  endsAt: string
  status: VisitStatus
  /** Null until the technician has reported. */
  outcome: VisitOutcome | null
  submittedAt: string | null
  address: VisitAddress | null
}

export interface FeeDecision {
  disposition: FeeDisposition
  /** Decimal string in SYP. */
  amount: string
  decidedAt: string
}

export interface VisitCompletion {
  outcome: VisitOutcome
  submittedAt: string
  /** Only present after a failed visit. */
  feeDecision: FeeDecision | null
}

export interface CompleteVisitRequest {
  outcome: VisitOutcome
}
