import type { ReturnInspectionRequest } from '@/features/inspections'

/**
 * Workflow types — the five commands that move an order and its units.
 *
 * Mirrored from the backend on branch `integration/asmaa-sana`:
 *   - `delivery/dto/delivery-workflow.dto.ts`     dispatch and handover bodies
 *   - `delivery/delivery-workflow.controller.ts`  their response schema
 *   - `delivery/dto/return-unit.dto.ts`           return-pickup and company-arrival
 *   - `insurance/settle-insurance.dto.ts`         the settlement body
 *   - `insurance/insurance-settlement.controller.ts` the settlement response
 */

/* ------------------------------------------------------------------ outbound */

/**
 * `PATCH /delivery/orders/{orderId}/dispatch`.
 *
 * The employee leaves the company location with the order. Every item must already
 * carry its PRE_DELIVERY inspection.
 */
export interface DispatchOrderRequest {
  companyLocationId: string
}

/**
 * `PATCH /delivery/orders/{orderId}/handover`.
 *
 * Both fields are cash-only. An online-paid order is handed over with `{}`; sending
 * cash fields for it is 409 CASH_COLLECTION_NOT_APPLICABLE, and omitting them for a
 * cash order is 409 FULL_CASH_COLLECTION_REQUIRED.
 */
export interface HandoverOrderRequest {
  cashPaymentReceived?: boolean
  /** Decimal string, at most 10 integer and 2 fraction digits. Must equal the order total. */
  amount?: string
  currency?: 'SYP'
}

/** What both outbound commands answer. `taskIds` are the order's outbound tasks. */
export interface OutboundCommandResult {
  orderId: string
  status: 'SENT' | 'RECEIVED'
  taskIds: string[]
}

/* -------------------------------------------------------------------- return */

export type ReturnOutcome = 'PICKED_UP' | 'MISSING'

/**
 * `PATCH /delivery/tasks/{taskId}/return-pickup`.
 *
 * A discriminated union, because the backend's rule is exact: a PICKED_UP outcome
 * REQUIRES the inspection and a MISSING outcome FORBIDS it (400
 * RETURN_INSPECTION_OUTCOME_MISMATCH either way). The type makes the wrong
 * combination unrepresentable.
 */
export type ReturnPickupRequest =
  | {
      unitId: string
      companyLocationId: string
      outcome: 'PICKED_UP'
      inspection: ReturnInspectionRequest
    }
  | { unitId: string; companyLocationId: string; outcome: 'MISSING' }

/** `PATCH /delivery/tasks/{taskId}/company-arrival`. */
export interface CompanyArrivalRequest {
  unitId: string
  companyLocationId: string
}

export type ReturnEventType = 'PICKED_UP' | 'MISSING' | 'EMPLOYEE_RECEIVED'

/**
 * The evidence row both return commands answer with (`ReturnUnitEvidenceDto`).
 *
 * Note what it does not carry: the id of the RETURN inspection `return-pickup` just
 * created. Settlement needs that id, so it is recovered from the order's inspection
 * list instead.
 */
export interface ReturnUnitEvidence {
  taskId: string
  orderId: string
  unitId: string
  employeeId: string
  companyLocationId: string
  eventType: ReturnEventType
  actorUserId: string
  occurredAt: string
}

/* ---------------------------------------------------------------- settlement */

/**
 * `POST /orders/{orderId}/items/{orderItemId}/insurance/settle`.
 *
 * `cashReceivedConfirmed` has an exact rule, enforced by the server:
 *   - decision GOOD, original payment CASH   -> must be `true`
 *   - decision GOOD, original payment ONLINE -> must be OMITTED
 *   - decision NOT_GOOD                      -> must be OMITTED (400 RETENTION_HAS_NO_REFUND)
 * The employee cannot read the payment method, so the first attempt omits the field
 * and the screen asks for the confirmation only when the server says it is needed.
 */
export interface SettleInsuranceRequest {
  conditionReportId: string
  cashReceivedConfirmed?: boolean
}

export type PaymentMethod = 'CASH' | 'ONLINE_MOCK'

/**
 * The recorded settlement. `amount` is a decimal STRING — never do float arithmetic
 * on it. `refundMethod` is null when the insurance was retained.
 */
export interface InsuranceSettlement {
  id: string
  orderItemId: string
  conditionReportId: string
  unitId: string
  decision: 'GOOD' | 'NOT_GOOD'
  amount: string
  currency: 'SYP'
  originalPaymentMethod: PaymentMethod
  refundMethod: PaymentMethod | null
  refundReference: string | null
  settledAt: string
}
