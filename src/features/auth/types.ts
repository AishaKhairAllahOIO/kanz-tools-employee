/**
 * Auth request types.
 *
 * These are request bodies used only by this feature, so they live here rather than
 * in `shared/types/api.ts` (which holds the contract types that `shared` itself
 * needs).
 *
 * Mirrored from the backend DTOs in `src/modules/auth/dto/auth.dto.ts`. The global
 * `ValidationPipe` runs with `forbidNonWhitelisted: true`, so one extra property is
 * a 400 — these interfaces must stay exact.
 */

/** `POST /auth/login` — `LoginRequest`. */
export interface LoginRequest {
  /** Must match `^\+[1-9]\d{7,14}$`. Trimmed server-side before validation. */
  phone: string
  password: string
}

/** `POST /auth/forgot-password` — `PhoneRequest`. */
export interface ForgotPasswordRequest {
  phone: string
}

/** `POST /auth/forgot-password/verify-otp` — `VerifyOtpRequest`. */
export interface VerifyOtpRequest {
  phone: string
  /** Exactly six digits. */
  otp: string
}

/**
 * `POST /auth/resend-otp` — `ResendOtpRequest`.
 *
 * The DTO's enum is `REGISTER | PASSWORD_RESET`. The Employee app never registers
 * anyone — employee accounts are created by an administrator — so the type pins the
 * value and REGISTER is unreachable from here.
 */
export interface ResendOtpRequest {
  phone: string
  purpose: 'PASSWORD_RESET'
}

/**
 * `POST /auth/reset-password` — `ResetPasswordRequest`.
 *
 * The field is `password`, not `newPassword`, and the minimum is 12 characters.
 */
export interface ResetPasswordRequest {
  /** Opaque grant from verify-otp: `^[A-Za-z0-9_-]{64}$`. */
  resetToken: string
  password: string
  passwordConfirmation: string
}

/** `POST /auth/refresh-token` — `RefreshTokenRequest`. The token goes in the BODY. */
export interface RefreshTokenRequest {
  refreshToken: string
}

/**
 * `POST /auth/logout` — `LogoutRequest`.
 *
 * `refreshToken` is optional in the DTO; omitting it makes the call a no-op
 * server-side. This app always sends one when it has one.
 */
export interface LogoutRequest {
  refreshToken?: string
}
