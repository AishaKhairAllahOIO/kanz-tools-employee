import type { ConditionGrade, InspectionStage, InsuranceDecision } from '../types'

/**
 * Arabic copy for the inspection enums, plus badge styling.
 *
 * The grade hints are not decoration: they tell the employee which option implies
 * which rule, before the form starts enforcing it.
 */

export const CONDITION_GRADE_LABELS: Record<ConditionGrade, string> = {
  EXCELLENT: 'ممتازة',
  GOOD: 'سليمة',
  FAIR: 'مقبولة',
  DAMAGED: 'تالفة',
}

export const CONDITION_GRADE_HINTS: Record<ConditionGrade, string> = {
  EXCELLENT: 'بحالة الجديد، بلا أي أثر استعمال',
  GOOD: 'سليمة تماماً — لا تُسجَّل معها أعطال',
  FAIR: 'آثار استعمال طبيعية',
  DAMAGED: 'يوجد عطل — تسجيله إلزامي',
}

export const CONDITION_GRADE_BADGE: Record<ConditionGrade, string> = {
  EXCELLENT: 'bg-success/10 text-success border-success/40',
  GOOD: 'bg-accent/10 text-accent border-accent/40',
  FAIR: 'bg-primary-soft text-secondary border-primary/40',
  DAMAGED: 'bg-error/5 text-error border-error/30',
}

export const INSPECTION_STAGE_LABELS: Record<InspectionStage, string> = {
  PRE_DELIVERY: 'فحص قبل الإرسال',
  RETURN: 'فحص عند الإرجاع',
}

export const INSURANCE_DECISION_LABELS: Record<InsuranceDecision, string> = {
  GOOD: 'إعادة مبلغ التأمين',
  NOT_GOOD: 'حجز مبلغ التأمين',
}

export const INSURANCE_DECISION_HINTS: Record<InsuranceDecision, string> = {
  GOOD: 'القطعة عادت بحالتها المتفق عليها',
  NOT_GOOD: 'يوجد ضرر أو نقص يستوجب حجز المبلغ',
}

/** Grade GOOD may carry no findings — the server rejects the combination. */
export function gradeAllowsFindings(grade: ConditionGrade): boolean {
  return grade !== 'GOOD'
}

/** Grade DAMAGED must carry at least one damage finding. */
export function gradeRequiresDamage(grade: ConditionGrade): boolean {
  return grade === 'DAMAGED'
}
