/**
 * Condition-inspection types.
 *
 * Mirrored from the backend on branch `integration/asmaa-sana`:
 *   - `src/modules/condition-reports/condition-report.dto.ts`     request bodies
 *   - `src/modules/condition-reports/condition-reports.controller.ts` response schema
 *   - `src/database/enums.ts`                                      the enums
 */

/**
 * How the item was judged.
 *
 * Four values, not two. Note that `GOOD` here is a condition grade and has nothing
 * to do with the `GOOD` of `InsuranceDecision` — they are different enums that
 * happen to share a member name.
 */
export type ConditionGrade = 'EXCELLENT' | 'GOOD' | 'FAIR' | 'DAMAGED'

export const CONDITION_GRADES = ['EXCELLENT', 'GOOD', 'FAIR', 'DAMAGED'] as const

/** Which leg of the journey the inspection belongs to. */
export type InspectionStage = 'PRE_DELIVERY' | 'RETURN'

/** Whether the customer's insurance deposit is refunded or retained. */
export type InsuranceDecision = 'GOOD' | 'NOT_GOOD'

/**
 * A photo attached to an inspection.
 *
 * Read-only in this application: the response carries evidence, but the backend has
 * no upload endpoint for it — `modules/media` contains nothing but an empty module.
 * So anything created here always comes back with an empty array.
 *
 * `fileSize` is a string, not a number: the query casts the column with `::text`.
 */
export interface InspectionEvidence {
  id: string
  mimeType: string | null
  fileSize: string | null
  uploadedBy: string | null
  createdAt: string
}

/**
 * One condition report.
 *
 * `insuranceDecision` and `pickupTaskId` are non-null only on a `RETURN` inspection:
 * the pre-delivery endpoint writes both as null, and only the return flow sets them.
 */
export interface ConditionInspection {
  id: string
  orderId: string
  orderItemId: string
  unitId: string
  employeeId: string
  actorUserId: string | null
  stage: InspectionStage
  conditionGrade: ConditionGrade
  damageFindings: string[]
  missingComponents: string[]
  conditionDescription: string | null
  notes: string | null
  pickupTaskId: string | null
  insuranceDecision: InsuranceDecision | null
  inspectedAt: string
  createdAt: string
  evidence: InspectionEvidence[]
}

/**
 * The findings shared by both stages (`ConditionFindingsDto`).
 *
 * The return flow extends this with a required `insuranceDecision`, so these fields
 * are modelled once here and reused rather than written twice.
 */
export interface ConditionFindings {
  conditionGrade: ConditionGrade
  /** At most 40 entries, each at most 500 characters, none blank. */
  damageFindings?: string[]
  missingComponents?: string[]
  /** At most 2000 characters. */
  notes?: string
  conditionDescription?: string
}

/**
 * `POST /orders/{orderId}/items/{orderItemId}/condition-inspections`.
 *
 * `stage` is a literal: the endpoint's DTO accepts `PRE_DELIVERY` and nothing else.
 * A `RETURN` inspection has no endpoint of its own — it is created inside
 * `return-pickup`, which is the workflow feature's job.
 */
export interface CreateInspectionRequest extends ConditionFindings {
  stage: 'PRE_DELIVERY'
}

/**
 * The inspection submitted INSIDE `return-pickup` (`ReturnInspectionDto`): the shared
 * findings plus a required insurance decision. It is never sent on its own.
 */
export interface ReturnInspectionRequest extends ConditionFindings {
  insuranceDecision: InsuranceDecision
}

/** Field limits, from the DTO's class-validator decorators. */
export const INSPECTION_LIMITS = {
  maxFindings: 40,
  maxFindingLength: 500,
  maxTextLength: 2000,
} as const
