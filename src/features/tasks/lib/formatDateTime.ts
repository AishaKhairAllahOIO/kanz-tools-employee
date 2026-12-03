/**
 * Date and time formatting for task screens.
 *
 * Arabic locale with Latin digits (`latn`): the employee reads these next to phone
 * numbers and ids, and mixing Arabic-Indic digits into that is harder to scan.
 *
 * Everything is rendered in the device's own time zone, which for a delivery
 * employee is the time zone the work happens in.
 */

const DATE_TIME = new Intl.DateTimeFormat('ar-SY-u-nu-latn', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const DATE_ONLY = new Intl.DateTimeFormat('ar-SY-u-nu-latn', { dateStyle: 'medium' })

/** Returns an em dash for a null timestamp, so a table cell is never blank. */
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
