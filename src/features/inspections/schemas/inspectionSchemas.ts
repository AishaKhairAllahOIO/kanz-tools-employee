import { z } from 'zod'

import { CONDITION_GRADES, INSPECTION_LIMITS } from '../types'
import type { ConditionFindings, CreateInspectionRequest } from '../types'

/**
 * Inspection form schema.
 *
 * Every rule mirrors the backend exactly — the DTO's class-validator decorators plus
 * the cross-field checks in `ConditionReportsService.findings()`. The server stays
 * authoritative; this exists so the employee is not told "invalid" after a round
 * trip for something the form could have caught.
 *
 * The three service rules, which are the ones worth getting right:
 *   1. no blank entry in either list      -> CONDITION_FINDINGS_CONFLICT
 *   2. grade GOOD with ANY finding        -> CONDITION_FINDINGS_CONFLICT
 *   3. grade DAMAGED with no damage entry -> CONDITION_FINDINGS_CONFLICT
 *
 * EXCELLENT and FAIR are unconstrained; the service checks only GOOD and DAMAGED.
 */

const { maxFindings, maxFindingLength, maxTextLength } = INSPECTION_LIMITS

/**
 * React Hook Form's `useFieldArray` needs objects, not bare strings, so each list
 * entry is `{ value }` in the form and is flattened to `string[]` on submit.
 */
const findingEntry = z.object({
  value: z
    .string()
    .trim()
    .min(1, 'لا يمكن ترك السطر فارغاً. احذفه أو اكتب فيه.')
    .max(maxFindingLength, `الحد ${maxFindingLength} حرف.`),
})

const optionalText = z
  .string()
  .max(maxTextLength, `الحد ${maxTextLength} حرف.`)

export const inspectionFormSchema = z
  .object({
    conditionGrade: z.enum(CONDITION_GRADES, { message: 'اختر درجة الحالة.' }),
    damageFindings: z.array(findingEntry).max(maxFindings, `الحد ${maxFindings} عنصراً.`),
    missingComponents: z.array(findingEntry).max(maxFindings, `الحد ${maxFindings} عنصراً.`),
    conditionDescription: optionalText,
    notes: optionalText,
  })
  .superRefine((values, context) => {
    const hasDamage = values.damageFindings.length > 0
    const hasMissing = values.missingComponents.length > 0

    // Rule 2 — a sound item cannot carry findings.
    if (values.conditionGrade === 'GOOD' && (hasDamage || hasMissing)) {
      context.addIssue({
        code: 'custom',
        path: ['conditionGrade'],
        message: 'الدرجة «سليمة» لا تقبل أعطالاً أو نواقص. غيّر الدرجة أو احذف البنود.',
      })
    }

    // Rule 3 — a damaged item must say what the damage is.
    if (values.conditionGrade === 'DAMAGED' && !hasDamage) {
      context.addIssue({
        code: 'custom',
        path: ['damageFindings'],
        message: 'الدرجة «تالفة» تستوجب تسجيل عطل واحد على الأقل.',
      })
    }
  })

export type InspectionFormValues = z.infer<typeof inspectionFormSchema>

/** A blank form. Both lists start empty — a blank row would fail rule 1 on submit. */
export const emptyInspectionForm: InspectionFormValues = {
  conditionGrade: 'GOOD',
  damageFindings: [],
  missingComponents: [],
  conditionDescription: '',
  notes: '',
}

/**
 * Form values to the findings both stages share.
 *
 * Empty strings are dropped rather than sent: the DTO marks these optional, and the
 * service trims then stores `null`, so sending `''` only adds noise to the wire.
 */
export function toFindingsRequest(values: InspectionFormValues): ConditionFindings {
  const damageFindings = values.damageFindings.map((entry) => entry.value.trim())
  const missingComponents = values.missingComponents.map((entry) => entry.value.trim())
  const conditionDescription = values.conditionDescription.trim()
  const notes = values.notes.trim()

  return {
    conditionGrade: values.conditionGrade,
    ...(damageFindings.length > 0 ? { damageFindings } : {}),
    ...(missingComponents.length > 0 ? { missingComponents } : {}),
    ...(conditionDescription ? { conditionDescription } : {}),
    ...(notes ? { notes } : {}),
  }
}

/** Form values to the body of `POST .../condition-inspections`. */
export function toCreateRequest(values: InspectionFormValues): CreateInspectionRequest {
  return { stage: 'PRE_DELIVERY', ...toFindingsRequest(values) }
}
