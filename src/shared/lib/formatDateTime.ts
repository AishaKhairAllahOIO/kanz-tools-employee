/**
 * Date and time formatting.
 *
 * Arabic locale with Latin digits (`latn`): these are read next to phone numbers and
 * record ids, and mixing Arabic-Indic digits into that is harder to scan.
 *
 * Everything renders in the device's own time zone, which for a delivery employee is
 * the time zone the work happens in.
 *
 * Lives in `shared` because more than one feature formats timestamps and neither
 * owns the convention.
 */

const DATE_TIME = new Intl.DateTimeFormat('ar-SY-u-nu-latn', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const DATE_ONLY = new Intl.DateTimeFormat('ar-SY-u-nu-latn', { dateStyle: 'medium' })

/** Returns an em dash for a null timestamp, so a field is never blank. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : DATE_TIME.format(date)
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : DATE_ONLY.format(date)
}
