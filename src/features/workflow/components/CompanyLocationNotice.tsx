/**
 * Shown instead of a command button when no company location is configured.
 *
 * Every workflow command carries a `companyLocationId`, and no endpoint lists the
 * locations, so the id comes from the environment. A production build without it
 * refuses to act — sending a guessed id would write a wrong custody record.
 */
export function CompanyLocationNotice() {
  return (
    <p role="alert" className="rounded-lg border border-error/30 bg-error/5 p-3 text-sm text-error">
      موقع الشركة غير مُعدّ في هذا الإصدار، لذلك لا يمكن تنفيذ هذه الخطوة. أبلغ مسؤول النظام.
    </p>
  )
}
