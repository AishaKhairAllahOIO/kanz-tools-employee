/**
 * Reading the claims out of an access token.
 *
 * The backend signs an HS256 JWT whose payload is
 * `{ sub, roles, permissions, employeeId }` (`modules/auth/interfaces.ts`). Neither
 * the login response nor `GET /account/me` carries the roles, so this is the only
 * place the frontend can learn them.
 *
 * ## This does not verify anything
 *
 * The signature is NOT checked, and could not be: the secret lives on the server.
 * Anyone can forge a token locally and make this function return whatever they like.
 *
 * That is acceptable because the claims are used for ONE purpose — deciding what to
 * render. Every endpoint is guarded server-side by `RolesGuard`, `PermissionsGuard`
 * and `AssignedTaskGuard`, so a forged token buys a forged menu and nothing else.
 * Never treat a claim read here as an authorization decision.
 */

export interface AccessTokenClaims {
  /** The user id. */
  sub: string
  roles: string[]
  permissions: string[]
  /** Null when the account has no employee profile. */
  employeeId: string | null
  /** Expiry, in seconds since the epoch, when the token carries one. */
  exp?: number
}

/** The role this application requires. */
export const EMPLOYEE_ROLE = 'EMPLOYEE'

function base64UrlDecode(segment: string): string | null {
  try {
    const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const binary = atob(padded)

    // `atob` yields one byte per character; re-read those bytes as UTF-8 so a
    // non-ASCII claim survives.
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
    return new TextDecoder().decode(bytes)
  } catch {
    return null
  }
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : []
}

/**
 * Decode the payload of a JWT.
 *
 * Returns `null` for anything that is not a well-formed token with a usable `sub` —
 * a malformed value must read as "no claims", never as an empty-but-valid session.
 */
export function decodeAccessToken(token: string | null | undefined): AccessTokenClaims | null {
  if (!token) return null

  const segments = token.split('.')
  if (segments.length !== 3) return null

  const json = base64UrlDecode(segments[1])
  if (!json) return null

  let payload: unknown
  try {
    payload = JSON.parse(json)
  } catch {
    return null
  }

  if (typeof payload !== 'object' || payload === null) return null

  const claims = payload as Record<string, unknown>
  if (typeof claims.sub !== 'string' || !claims.sub) return null

  return {
    sub: claims.sub,
    roles: asStringArray(claims.roles),
    permissions: asStringArray(claims.permissions),
    employeeId: typeof claims.employeeId === 'string' ? claims.employeeId : null,
    exp: typeof claims.exp === 'number' ? claims.exp : undefined,
  }
}

/**
 * Does this account hold the Employee role?
 *
 * Seeded accounts carry `['CLIENT', 'EMPLOYEE']` — every account also gets CLIENT —
 * so this must test membership, never equality or first position.
 */
export function hasEmployeeRole(claims: AccessTokenClaims | null): boolean {
  return claims?.roles.includes(EMPLOYEE_ROLE) ?? false
}
