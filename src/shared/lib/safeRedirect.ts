/**
 * Open-redirect guard — EMP-1.
 *
 * `/login?redirect=…` is attacker-controllable: anyone can send an employee a link
 * with any value in it. Only a same-origin, relative path is ever accepted.
 *
 * Rejected:
 *   https://evil.example/x   any scheme
 *   //evil.example/x         protocol-relative — a real browser treats this as absolute
 *   \\evil.example\x         backslashes, which some browsers normalize to slashes
 *   /\evil.example           the mixed form of the same trick
 *   javascript:…  data:…     non-navigational schemes
 *   orders                   not rooted; would resolve against the current path
 */

const FALLBACK = '/'

export function safeRedirect(value: string | null | undefined, fallback = FALLBACK): string {
  if (!value) return fallback

  const target = value.trim()

  // Must be rooted, and must not be empty after trimming.
  if (!target.startsWith('/')) return fallback

  // Protocol-relative and backslash variants: "//host", "/\host", "\\host".
  if (target.startsWith('//') || target.startsWith('/\\')) return fallback

  // A backslash anywhere is never legitimate in a path we generate.
  if (target.includes('\\')) return fallback

  // Control characters can be used to smuggle a scheme past naive checks.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(target)) return fallback

  // A scheme cannot appear in a rooted relative path, but check explicitly in case
  // the string was assembled oddly upstream.
  if (/^\/[^/]*:/.test(target.split('?')[0] ?? '')) return fallback

  return target
}

/** Builds the `redirect` query value for a guard bounce. */
export function buildRedirectParam(pathname: string, search: string): string {
  return `${pathname}${search}`
}
