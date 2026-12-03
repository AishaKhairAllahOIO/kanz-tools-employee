import { apiClient, publicClient } from '@/shared/api/client'
import type {
  LogoutResult,
  OtpIssuance,
  PasswordResetResult,
  ResetGrant,
  SessionPair,
  SuccessEnvelope,
} from '@/shared/types/api'

import type {
  ForgotPasswordRequest,
  LoginRequest,
  LogoutRequest,
  ResendOtpRequest,
  ResetPasswordRequest,
  VerifyOtpRequest,
} from '../types'

/**
 * Auth endpoint functions — the real implementation.
 *
 * The only module in the application that knows these path strings. Each function
 * unwraps the `{ data }` envelope so hooks receive a domain object.
 *
 * Paths are relative to `VITE_API_BASE_URL`, whose documented base is `/api/v1`.
 *
 * Nothing imports this file directly except `api/index.ts`, which chooses between it
 * and the mock. Import `authApi` from there.
 *
 * Client choice is deliberate:
 *  - `publicClient` for every `@Public()` endpoint — no Bearer header is ever
 *    attached, and a 401 from them cannot trigger refresh-and-retry.
 *  - `apiClient` for logout, which the controller guards with a bearer token.
 */

const AUTH_PATHS = {
  login: '/auth/login',
  forgotPassword: '/auth/forgot-password',
  verifyPasswordResetOtp: '/auth/forgot-password/verify-otp',
  resendOtp: '/auth/resend-otp',
  resetPassword: '/auth/reset-password',
  refreshToken: '/auth/refresh-token',
  logout: '/auth/logout',
} as const

/**
 * `POST /auth/login`. Public. Returns 201.
 *
 * Issues a session for ANY platform role, so the caller must gate on the token's
 * claims. The response carries no user object and no `tokenType`.
 */
export async function login(payload: LoginRequest): Promise<SessionPair> {
  const { data } = await publicClient.post<SuccessEnvelope<SessionPair>>(AUTH_PATHS.login, payload)
  return data.data
}

/**
 * `POST /auth/forgot-password`. Public.
 *
 * The response is deliberately generic and does not reveal whether the phone is
 * registered — the service returns the same body either way.
 */
export async function forgotPassword(payload: ForgotPasswordRequest): Promise<OtpIssuance> {
  const { data } = await publicClient.post<SuccessEnvelope<OtpIssuance>>(
    AUTH_PATHS.forgotPassword,
    payload,
  )
  return data.data
}

/** `POST /auth/forgot-password/verify-otp`. Public. Issues a reset grant, NOT a session. */
export async function verifyPasswordResetOtp(payload: VerifyOtpRequest): Promise<ResetGrant> {
  const { data } = await publicClient.post<SuccessEnvelope<ResetGrant>>(
    AUTH_PATHS.verifyPasswordResetOtp,
    payload,
  )
  return data.data
}

/**
 * `POST /auth/resend-otp`. Public.
 *
 * The request type pins `purpose` to PASSWORD_RESET: this app never registers a user,
 * so REGISTER must never be sent from here. Server-side, PASSWORD_RESET is routed
 * straight back into `forgotPassword`, so the response shape is identical.
 */
export async function resendPasswordResetOtp(payload: ResendOtpRequest): Promise<OtpIssuance> {
  const { data } = await publicClient.post<SuccessEnvelope<OtpIssuance>>(
    AUTH_PATHS.resendOtp,
    payload,
  )
  return data.data
}

/**
 * `POST /auth/reset-password`. Public.
 *
 * Does NOT create a session. It reports how many refresh sessions it revoked — a
 * successful reset signs the account out everywhere.
 */
export async function resetPassword(payload: ResetPasswordRequest): Promise<PasswordResetResult> {
  const { data } = await publicClient.post<SuccessEnvelope<PasswordResetResult>>(
    AUTH_PATHS.resetPassword,
    payload,
  )
  return data.data
}

/**
 * `POST /auth/refresh-token`. Public — authenticated by the token in the BODY, never
 * by a Bearer header.
 *
 * The server rotates: the submitted refresh token is dead afterwards and BOTH
 * returned tokens must replace the stored pair. Only the single-flight bridge calls
 * this; there is deliberately no `useRefreshToken` hook, because a second concurrent
 * call returns REFRESH_TOKEN_REUSE and revokes the whole token family.
 */
export async function refreshSession(refreshToken: string): Promise<SessionPair> {
  const { data } = await publicClient.post<SuccessEnvelope<SessionPair>>(AUTH_PATHS.refreshToken, {
    refreshToken,
  })
  return data.data
}

/**
 * `POST /auth/logout`. Requires Bearer + the session's refresh token in the body.
 *
 * `skipAuthRefresh` opts this request out of refresh-and-retry: if the access token
 * has already expired we must NOT refresh first, because rotation would invalidate
 * the refresh token we are about to send in the body.
 */
export async function logout(payload: LogoutRequest): Promise<LogoutResult> {
  const { data } = await apiClient.post<SuccessEnvelope<LogoutResult>>(
    AUTH_PATHS.logout,
    payload,
    { skipAuthRefresh: true },
  )
  return data.data
}
