/**
 * Public API of the "inspections" feature.
 *
 * Everything another layer may use is exported here. Deep imports into this
 * feature's internals are blocked by ESLint (see eslint.config.js).
 *
 * The form and its parts are exported because the workflow feature reuses them: a
 * RETURN inspection has no endpoint of its own — it is submitted inside
 * `return-pickup` — but it is the same form plus an insurance decision.
 *
 * `inspectionMockStore` is the one deliberate exception to "no internals": the
 * workflow mock has to read and write the same in-memory reports the inspections mock
 * serves, or a mock-mode pickup would never show up in the inspection list.
 */

export { inspectionRoutes, preloadInspectionPages } from './routes'
export { inspectionMockStore } from './mock/store'

export { useInspection, useOrderInspections, useCreateInspection } from './hooks/useInspections'

export { InspectionSummary } from './components/InspectionSummary'
export { InspectionForm } from './components/InspectionForm'
export { ConditionGradePicker } from './components/ConditionGradePicker'
export { InsuranceDecisionPicker } from './components/InsuranceDecisionPicker'
export { FindingsList } from './components/FindingsList'

export {
  CONDITION_GRADE_BADGE,
  CONDITION_GRADE_HINTS,
  CONDITION_GRADE_LABELS,
  INSPECTION_STAGE_LABELS,
  INSURANCE_DECISION_HINTS,
  INSURANCE_DECISION_LABELS,
  gradeAllowsFindings,
  gradeRequiresDamage,
} from './lib/inspectionLabels'

export { CONDITION_GRADES, INSPECTION_LIMITS } from './types'
export type {
  ConditionFindings,
  ConditionGrade,
  ConditionInspection,
  CreateInspectionRequest,
  InspectionEvidence,
  InspectionStage,
  InsuranceDecision,
  ReturnInspectionRequest,
} from './types'
