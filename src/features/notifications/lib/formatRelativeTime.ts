/**
 * "قبل 5 دقائق" style labels for the notification list.
 *
 * `Intl.RelativeTimeFormat` handles Arabic plural forms, so there is no hand-written
 * "دقيقة / دقيقتان / دقائق" logic here. Anything over a week falls back to a date.
 */
const rtf = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' })

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export function formatRelativeTime(iso: string, now: number = Date.now()): string {
  const time = new Date(iso).getTime()
  if (Number.isNaN(time)) return ''

  const diff = time - now // negative = in the past
  const abs = Math.abs(diff)

  if (abs < MINUTE) return 'الآن'
  if (abs < HOUR) return rtf.format(Math.round(diff / MINUTE), 'minute')
  if (abs < DAY) return rtf.format(Math.round(diff / HOUR), 'hour')
  if (abs < 7 * DAY) return rtf.format(Math.round(diff / DAY), 'day')

  return new Date(time).toLocaleDateString('ar', { year: 'numeric', month: 'long', day: 'numeric' })
}
