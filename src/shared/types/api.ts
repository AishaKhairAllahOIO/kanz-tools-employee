/**
 * API contract types.
 *
 * Mirrored from the backend's own source: `src/config/working-openapi.ts`, the auth
 * and account controllers, and `src/common/filters/all-exceptions.filter.ts` on the
 * branch `integration/asmaa-sana`. Nothing here may be widened, renamed or invented.
 *
 * See `docs/BACKEND-CONTRACT.md` for where each shape comes from.
 */

/* ------------------------------------------------------------------ envelopes */

/**
 * Every successful response.
 *
 * `ResponseEnvelopeInterceptor` wraps whatever a controller returns in `{ data }`.
 * There is no top-level `meta`: a paginated endpoint puts its cursor inside `data`
 * (see `CursorPage`).
 */
export interface SuccessEnvelope<TData> {
  data: TData
}

/** A cursor-paginated collection, as `cursorPage()` builds it. */
export interface CursorPage<TItem> {
  items: TItem[]
  /** Opaque base64url cursor for the next page, or `null` on the last page. */
  nextCursor: string | null
}

/**
 * Stable, machine-readable error codes. Branch on these — never on `message` text.
 *
 * Collected from the explicit contracts in `working-openapi.ts` and from every
 * `code` the services throw.
 */
export type ErrorCode =
  // transport / generic — AllExceptionsFilter.codeForStatus
  | 'VALIDATION_ERROR'
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'TOO_MANY_REQUESTS'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR'
  // auth
  | 'INVALID_CREDENTIALS'
  | 'PHONE_NOT_VERIFIED'
  | 'ACCOUNT_DISABLED'
  | 'PHONE_ALREADY_REGISTERED'
  | 'PASSWORD_MISMATCH'
  | 'RESET_TOKEN_INVALID'
  | 'REFRESH_TOKEN_INVALID'
  | 'REFRESH_TOKEN_EXPIRED'
  | 'REFRESH_TOKEN_REUSE'
  | 'UNAUTHENTICATED'
  // otp
  | 'OTP_INVALID'
  | 'OTP_EXPIRED'
  | 'OTP_ALREADY_USED'
  | 'OTP_ATTEMPTS_EXCEEDED'
  | 'OTP_DELIVERY_FAILED'
  // rate limiting
  | 'RATE_LIMITED'
  | 'AUTH_RATE_LIMIT_UNAVAILABLE'
  // pagination
  | 'INVALID_CURSOR'
  // employee scope — thrown by the delivery, inspection and settlement services
  | 'EMPLOYEE_PROFILE_REQUIRED'
  | 'EMPLOYEE_NOT_ELIGIBLE'
  | 'TASK_NOT_ASSIGNED'
  | 'DELIVERY_TASK_NOT_FOUND'
  | 'ORDER_NOT_FOUND'
  | 'ORDER_ITEM_NOT_FOUND'
  // condition inspections
  | 'INSPECTION_ACTOR_NOT_ELIGIBLE'
  | 'INSPECTION_PERMISSION_REQUIRED'
  | 'INSPECTION_TASK_NOT_ASSIGNED'
  | 'INSPECTION_UNIT_NOT_FOUND'
  | 'PRE_DELIVERY_CUSTODY_REQUIRED'
  | 'CONDITION_REPORT_ALREADY_EXISTS'
  | 'CONDITION_REPORT_NOT_FOUND'
  | 'CONDITION_FINDINGS_CONFLICT'
  // workflow — outbound (dispatch, handover)
  | 'CASH_COLLECTION_NOT_APPLICABLE'
  | 'COMPANY_CUSTODY_REQUIRED'
  | 'COMPANY_ORIGIN_REQUIRED'
  | 'CUSTOMER_DESTINATION_REQUIRED'
  | 'DELIVERY_ZONE_CHANGED'
  | 'DISPATCH_EVIDENCE_REQUIRED'
  | 'FULL_CASH_COLLECTION_REQUIRED'
  | 'ONLINE_PAYMENT_REQUIRED'
  | 'OUTBOUND_TRANSITION_CONFLICT'
  | 'OUTBOUND_TASK_NOT_ASSIGNED'
  | 'PAYMENT_ORDER_MISMATCH'
  | 'PRE_DELIVERY_INSPECTION_REQUIRED'
  | 'TECHNICIAN_COMPLETION_UNAVAILABLE'
  // workflow — return custody
  | 'COMPANY_LOCATION_REQUIRED'
  | 'RETURN_ACTOR_NOT_ELIGIBLE'
  | 'RETURN_ADDRESS_NOT_VERIFIED'
  | 'RETURN_ASSIGNMENT_CONFLICT'
  | 'RETURN_EVENT_ALREADY_RECORDED'
  | 'RETURN_INSPECTION_OUTCOME_MISMATCH'
  | 'RETURN_INSPECTION_REQUIRED'
  | 'RETURN_ORDER_NOT_ELIGIBLE'
  | 'RETURN_PICKUP_CONFLICT'
  | 'RETURN_PICKUP_REQUIRED'
  | 'RETURN_TASKS_INCOMPLETE'
  | 'RETURN_TASK_NOT_ASSIGNED'
  | 'RETURN_TASK_NOT_ELIGIBLE'
  | 'RETURN_TASK_NOT_FOUND'
  | 'RETURN_UNIT_MISMATCH'
  | 'RETURN_UNIT_NOT_FOUND'
  | 'SUCCESSFUL_HANDOVER_REQUIRED'
  | 'EMPLOYEE_NOT_FOUND'
  // workflow — insurance settlement
  | 'CASH_REFUND_CONFIRMATION_INVALID'
  | 'IDEMPOTENCY_KEY_REQUIRED'
  | 'IDEMPOTENCY_KEY_REUSED'
  | 'INITIAL_INSURANCE_DECISION_REQUIRED'
  | 'INSURANCE_ALREADY_SETTLED'
  | 'ORDER_NOT_SETTLEABLE'
  | 'ORIGINAL_PAID_PAYMENT_REQUIRED'
  | 'RETENTION_HAS_NO_REFUND'
  | 'SETTLEMENT_ACTOR_NOT_ELIGIBLE'
  | 'SETTLEMENT_TASK_NOT_ASSIGNED'
  // technician visit
  | 'TECHNICIAN_VISIT_NOT_FOUND'
  | 'TECHNICIAN_VISIT_NOT_CONFIRMED'
  | 'TECHNICIAN_OUTCOME_ALREADY_RECORDED'
  | 'ORIGINAL_TECHNICIAN_PAYMENT_REQUIRED'
  | 'ORIGINAL_CASH_COLLECTION_REQUIRED'
  | 'MOCK_REFUND_CONFIRMATION_FAILED'

/**
 * The error body.
 *
 * `AllExceptionsFilter` emits exactly `{ code, message, details }` and nothing else.
 * There is no `requestId` and no `X-Request-Id` header anywhere in the backend, so
 * none is read or displayed.
 *
 * `details` is `string[]` for a validation failure — NestJS's `ValidationPipe`
 * produces class-validator sentences, not `{ field, message }` objects — and `null`
 * for every other error.
 */
export interface ApiErrorBody {
  /** Typed as a widened string so an unknown future code does not crash the parser. */
  code: ErrorCode | (string & {})
  /** The server's own English text. Parsed for diagnostics; never rendered. */
  message: string
  details: unknown
}

export interface ErrorEnvelope {
  error: ApiErrorBody
}

/* -------------------------------------------------------------------- session */

/**
 * What `POST /auth/login`, `/auth/verify-otp` and `/auth/refresh-token` return.
 *
 * Mirrors `AuthService.AuthSession` and the `SessionPair` schema. There is NO `user`
 * object and NO `tokenType`: the account is read separately from `GET /account/me`,
 * and the role claims live inside the access token (see `shared/lib/accessToken.ts`).
 *
 * After a refresh the server has rotated the pair: BOTH tokens must be replaced.
 */
export interface SessionPair {
  /** A signed JWT. Its payload carries `roles`, `permissions` and `employeeId`. */
  accessToken: string
  /** An opaque 64-character credential, not a JWT. */
  refreshToken: string
  /** Access-token lifetime in seconds. */
  expiresIn: number
  /** Refresh-token lifetime in seconds. */
  refreshExpiresIn: number
}

/* -------------------------------------------------------------------- account */

export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DELETED'

/**
 * `GET /account/me` and `PATCH /account/me`.
 *
 * Mirrors the `AccountProfile` schema and `AuthService.me()`.
 *
 * Note what is NOT here: `roles`. The account endpoint does not return them, so role
 * gating reads the access token's claims instead.
 */
export interface AccountProfile {
  id: string
  fullName: string
  phone: string
  status: AccountStatus
  phoneVerifiedAt: string | null
  /** Non-null when the account also has a Provider profile. Unused by this app. */
  provider: { userId: string } | null
}

/* ------------------------------------------------------------------------ otp */

/** `OtpIssuance` — forgot-password and resend-otp. */
export interface OtpIssuance {
  message: string
  /** OTP lifetime in seconds. Read it from the response; never hard-code it. */
  expiresIn: number
  /** Resend cooldown in seconds. Read it from the response; never hard-code it. */
  resendAvailableIn: number
}

/**
 * `ResetGrant` — `POST /auth/forgot-password/verify-otp`.
 *
 * `resetToken` is NOT an access token: it authorizes `POST /auth/reset-password` only.
 * It is never stored in the session, in localStorage, in the URL or in a log.
 */
export interface ResetGrant {
  resetToken: string
  expiresIn: number
}

/** `PasswordResetResult` — how many refresh sessions the reset revoked. */
export interface PasswordResetResult {
  revokedSessions: number
}

/** `LogoutResult`. */
export interface LogoutResult {
  loggedOut: boolean
}
