import { AxiosError, AxiosHeaders } from 'axios'

import type {
  LogoutResult,
  OtpIssuance,
  PasswordResetResult,
  ResetGrant,
  SessionPair,
} from '@/shared/types/api'

import type {
  ForgotPasswordRequest,
  LoginRequest,
  LogoutRequest,
  ResendOtpRequest,
  ResetPasswordRequest,
  VerifyOtpRequest,
} from '../types'

import {
  MOCK_ACCESS_EXPIRES_IN,
  MOCK_OTP,
  MOCK_OTP_EXPIRES_IN,
  MOCK_REFRESH_EXPIRES_IN,
  MOCK_RESEND_COOLDOWN,
  claimsForAccount,
  findMockAccountByPhone,
  findMockAccountByUserId,
} from './data'
import type { MockAccount } from './data'

/**
 * Auth endpoints, served from memory.
 *
 * Same function names, same signatures, same return types as `authApi.ts`. Selected
 * by `api/index.ts` when `VITE_USE_MOCK=true`; nothing else in the feature knows
 * which implementation it is talking to.
 *
 * Two things make this a useful stand-in rather than a stub:
 *
 *  - The access token is a REAL (unsigned) JWT. The role gate decodes the token's
 *    payload, so a random string would make every mock login fail. The signature
 *    segment is deliberately junk — nothing here verifies it, and the server would
 *    reject it instantly.
 *  - Failures are thrown as `AxiosError`s carrying the backend's exact error
 *    envelope, so `normalizeApiError` classifies them the same way it would a real
 *    response. A plain `throw new Error()` would be reported as "unexpected error".
 *
 * Not simulated, by design: bearer injection, refresh-and-retry and the
 * expired-session flow all live below this layer and are bypassed entirely.
 */

/* ------------------------------------------------------------------ plumbing */

/** A visible but unobtrusive delay, so loading states actually render. */
function delay(): Promise<void> {
  const ms = 150 + Math.random() * 250
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function base64Url(value: string): string {
  const bytes = new TextEncoder().encode(value)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * Build the error the real transport would have produced.
 *
 * `AllExceptionsFilter` emits `{ error: { code, message, details } }`, so that is
 * exactly what the fake response body carries.
 */
function apiError(status: number, code: string, message: string, details: unknown = null) {
  const headers = new AxiosHeaders()
  const config = { headers } as never

  return new AxiosError(message, String(status), config, null, {
    status,
    statusText: '',
    headers,
    config,
    data: { error: { code, message, details } },
  })
}

/** An unsigned JWT whose payload matches `AccessTokenPayload` on the backend. */
function issueAccessToken(account: MockAccount): string {
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = base64Url(
    JSON.stringify({
      ...claimsForAccount(account),
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + MOCK_ACCESS_EXPIRES_IN,
    }),
  )
  return `${header}.${payload}.mock-signature-not-verified`
}

/** The backend's refresh and reset credentials are opaque `^[A-Za-z0-9_-]{64}$`. */
function issueOpaqueToken(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  const random = crypto.getRandomValues(new Uint8Array(64))
  return Array.from(random, (byte) => alphabet[byte % alphabet.length]).join('')
}

function issueSession(account: MockAccount): SessionPair {
  const session: SessionPair = {
    accessToken: issueAccessToken(account),
    refreshToken: issueOpaqueToken(),
    expiresIn: MOCK_ACCESS_EXPIRES_IN,
    refreshExpiresIn: MOCK_REFRESH_EXPIRES_IN,
  }
  liveRefreshTokens.set(session.refreshToken, account.userId)
  return session
}

/* --------------------------------------------------------------------- state */

/** refreshToken -> userId. Rotation deletes the old entry, as the server does. */
const liveRefreshTokens = new Map<string, string>()
/** phone -> whether a password-reset code is outstanding. */
const openOtpChallenges = new Set<string>()
/** resetToken -> phone. Single use. */
const openResetGrants = new Map<string, string>()

/* ------------------------------------------------------------------ endpoints */

export async function login(payload: LoginRequest): Promise<SessionPair> {
  await delay()

  const account = findMockAccountByPhone(payload.phone)

  // The server answers the same way for an unknown phone and a wrong password.
  if (!account || account.password !== payload.password) {
    throw apiError(401, 'INVALID_CREDENTIALS', 'Invalid phone number or password')
  }
  if (!account.active) {
    throw apiError(403, 'ACCOUNT_DISABLED', 'Account is disabled')
  }

  return issueSession(account)
}

export async function forgotPassword(payload: ForgotPasswordRequest): Promise<OtpIssuance> {
  await delay()

  // Deliberately generic: the response must not reveal whether the phone exists.
  const account = findMockAccountByPhone(payload.phone)
  if (account?.active) openOtpChallenges.add(account.phone)

  return {
    message: 'If this phone number is eligible, an OTP will be sent.',
    expiresIn: MOCK_OTP_EXPIRES_IN,
    resendAvailableIn: MOCK_RESEND_COOLDOWN,
  }
}

export async function verifyPasswordResetOtp(payload: VerifyOtpRequest): Promise<ResetGrant> {
  await delay()

  const account = findMockAccountByPhone(payload.phone)

  if (!account || !openOtpChallenges.has(account.phone)) {
    throw apiError(422, 'OTP_INVALID', 'OTP is invalid or expired')
  }
  if (payload.otp !== MOCK_OTP) {
    throw apiError(422, 'OTP_INVALID', 'OTP is invalid or expired')
  }

  openOtpChallenges.delete(account.phone)

  const resetToken = issueOpaqueToken()
  openResetGrants.set(resetToken, account.phone)

  return { resetToken, expiresIn: MOCK_OTP_EXPIRES_IN }
}

export async function resendPasswordResetOtp(payload: ResendOtpRequest): Promise<OtpIssuance> {
  // PASSWORD_RESET is routed straight back into forgotPassword server-side.
  return forgotPassword({ phone: payload.phone })
}

export async function resetPassword(payload: ResetPasswordRequest): Promise<PasswordResetResult> {
  await delay()

  if (payload.password !== payload.passwordConfirmation) {
    throw apiError(422, 'PASSWORD_MISMATCH', 'Password confirmation does not match')
  }

  const phone = openResetGrants.get(payload.resetToken)
  if (!phone) {
    throw apiError(422, 'RESET_TOKEN_INVALID', 'Reset token is invalid or expired')
  }

  const account = findMockAccountByPhone(phone)
  openResetGrants.delete(payload.resetToken)

  if (account) {
    // The change is visible to a later mock login within this page session.
    account.password = payload.password
  }

  // A reset revokes every refresh session the account holds.
  let revokedSessions = 0
  for (const [token, userId] of liveRefreshTokens) {
    if (userId === account?.userId) {
      liveRefreshTokens.delete(token)
      revokedSessions += 1
    }
  }

  return { revokedSessions }
}

export async function refreshSession(refreshToken: string): Promise<SessionPair> {
  await delay()

  const userId = liveRefreshTokens.get(refreshToken)
  if (!userId) {
    throw apiError(401, 'REFRESH_TOKEN_INVALID', 'Refresh token is invalid or expired')
  }

  const account = findMockAccountByUserId(userId)
  if (!account) {
    throw apiError(401, 'REFRESH_TOKEN_INVALID', 'Refresh token is invalid or expired')
  }

  // Rotate: the submitted token dies here, exactly as it does server-side.
  liveRefreshTokens.delete(refreshToken)
  return issueSession(account)
}

export async function logout(payload: LogoutRequest): Promise<LogoutResult> {
  await delay()

  if (payload.refreshToken) liveRefreshTokens.delete(payload.refreshToken)
  return { loggedOut: true }
}
