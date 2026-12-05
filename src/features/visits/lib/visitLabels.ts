import type { FeeDisposition, VisitStatus } from '../types'

/** Arabic copy and badge styling for the visit enums, in one place. */

export const VISIT_STATUS_LABELS: Record<VisitStatus, string> = {
  PENDING: 'بانتظار تأكيد الإسناد',
  CONFIRMED: 'مؤكدة',
  COMPLETED: 'تمت',
  CANCELLED: 'ملغاة',
}

export const VISIT_STATUS_BADGE: Record<VisitStatus, string> = {
  PENDING: 'border-border bg-surface text-muted',
  CONFIRMED: 'border-state-wait-text/25 bg-state-wait text-state-wait-text',
  COMPLETED: 'border-state-done-text/25 bg-state-done text-state-done-text',
  CANCELLED: 'border-state-bad-text/25 bg-state-bad text-state-bad-text',
}

/**
 * What happens to the visit fee after a failed visit. The technician never touches the
 * money — this only tells him the customer is looked after.
 */
export const FEE_DISPOSITION_NOTES: Record<FeeDisposition, string> = {
  NO_REFUND_DUE: 'لم يدفع العميل أجرة الزيارة، فلا يوجد مبلغ للاسترجاع.',
  CASH_REFUND_PENDING: 'ستعيد الإدارة أجرة الزيارة نقداً للعميل.',
  ONLINE_MOCK_REFUND_PENDING: 'استرجاع أجرة الزيارة للعميل قيد المعالجة.',
  ONLINE_MOCK_REFUNDED: 'أُعيدت أجرة الزيارة للعميل تلقائياً.',
}

/** Shown when the fee decision is not available (e.g. the screen was reopened later). */
export const FEE_UNKNOWN_NOTE = 'الإدارة ستتولى أمر أجرة الزيارة مع العميل.'
