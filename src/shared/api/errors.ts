import axios from 'axios'

import { FIELD_INVALID_MESSAGE, TRANSPORT_MESSAGES, messageForCode } from '@/shared/api/errorMessages'
import type { ApiErrorBody, ErrorCode } from '@/shared/types/api'

/**
 * Error normalization.
 *
 * Every error in the application passes through here. UI code must never inspect an
 * `AxiosError`, a status number or a response body directly.
 *
 * Behaviour branches on the API's stable `error.code`, never on message text. The
 * server's `message` is parsed (it is useful in logs) but is NOT rendered: all
 * user-facing copy comes from `errorMessages.ts`.
 */

/** Transport-level classification, for failures that may not have a response body. */
export type ApiErrorKind = 'network' | 'timeout' | 'canceled' | 'client' | 'server' | 'unknown'

export interface NormalizedApiError {
  kind: ApiErrorKind
  /** HTTP status, when the request reached the server and came back. */
  status?: number
  /** The API's stable error code, when the body carried one. Branch on this. */
  code?: ErrorCode | (string & {})
  /** User-facing Arabic copy, owned by the frontend. Safe to render. */
  message: string
  /** Raw server message. For logging and diagnostics only — do not render it. */
  serverMessage?: string
  /** Field name -> Arabic copy, ready for `setError`. Empty unless validation failed. */
  fieldErrors: Record<string, string>
  /** The raw English validation sentences. Diagnostics only — never rendered. */
  details: string[]
  /** Seconds to wait, from the `Retry-After` header, when the server sent one. */
  retryAfterSeconds?: number
  /** Whether offering a Retry makes sense. Never true for a 4xx. */
  retryable: boolean
  /** The original error, for logging. Never render this. */
  cause: unknown
}

/* ------------------------------------------------------------- type narrowing */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** Structural guard for the documented `{ error: { code, message, details } }` envelope. */
export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (!isRecord(value)) return false
  return typeof value.code === 'string' && typeof value.message === 'string'
}

function readErrorEnvelope(data: unknown): ApiErrorBody | undefined {
  if (!isRecord(data)) return undefined
  const { error } = data
  return isApiErrorBody(error) ? error : undefined
}

/**
 * The code to branch on.
 *
 * Most backend services throw `new ConflictException('SOME_SPECIFIC_CODE')`. NestJS
 * hands the filter a bare string, so the filter answers with the status's GENERIC
 * code and puts the specific one in `message`:
 *
 *   { "error": { "code": "CONFLICT", "message": "PRE_DELIVERY_INSPECTION_REQUIRED" } }
 *
 * Reading only `code` would collapse every conflict into one sentence. So when the
 * body's code is one of the generic status codes and its message is itself an
 * UPPER_SNAKE identifier, that identifier is the real code. A body that carries its
 * own specific `code` (the auth errors) is returned untouched.
 */
const GENERIC_STATUS_CODES = new Set([
  'BAD_REQUEST',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'TOO_MANY_REQUESTS',
  'SERVICE_UNAVAILABLE',
])

const CODE_SHAPED = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/

function effectiveCode(body: ApiErrorBody | undefined): string | undefined {
  if (!body) return undefined
  if (GENERIC_STATUS_CODES.has(body.code) && CODE_SHAPED.test(body.message)) return body.message
  return body.code
}

/**
 * The raw validation sentences.
 *
 * NestJS's `ValidationPipe` hands `AllExceptionsFilter` a `string[]` of
 * class-validator messages, and the filter passes it straight through as `details`.
 * They are NOT `{ field, message }` objects.
 */
function readDetails(body: ApiErrorBody | undefined): string[] {
  if (!Array.isArray(body?.details)) return []
  return body.details.filter((entry): entry is string => typeof entry === 'string')
}

/**
 * Which fields failed validation.
 *
 * class-validator opens each sentence with the property path, for example
 * `"phone must match /^\\+[1-9]\\d{7,14}$/ regular expression"` or
 * `"inspection.conditionGrade must be one of ..."`. The leading token is therefore
 * the field, and it is the only part of the sentence that is useful here — the rest
 * is English prose we do not show. Every matched field gets the same Arabic copy.
 */
function readFieldErrors(details: string[]): Record<string, string> {
  const result: Record<string, string> = {}

  for (const detail of details) {
    const field = detail.split(' ', 1)[0]
    // A sentence that does not start with a plausible property path tells us nothing.
    if (!field || !/^[A-Za-z_$][\w$]*(\.[\w$]+|\[\d+\])*$/.test(field)) continue
    result[field] ??= FIELD_INVALID_MESSAGE
  }

  return result
}

function readRetryAfter(error: unknown): number | undefined {
  if (!axios.isAxiosError(error)) return undefined

  const raw = error.response?.headers?.['retry-after']
  if (raw === undefined || raw === null) return undefined

  const seconds = Number(raw)
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined
}

/* ------------------------------------------------------------- public helpers */

export function getErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined
}

export function isNetworkError(error: unknown): boolean {
  return axios.isAxiosError(error) && !error.response && error.code !== 'ECONNABORTED'
}

export function isTimeoutError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.code === 'ECONNABORTED'
}

export function isCanceledError(error: unknown): boolean {
  return axios.isCancel(error)
}

/** The API error body, when the response carried the documented envelope. */
export function getApiError(error: unknown): ApiErrorBody | undefined {
  if (!axios.isAxiosError(error)) return undefined
  return readErrorEnvelope(error.response?.data)
}

/** The stable error code, when there is one. This is what features branch on. */
export function getErrorCode(error: unknown): string | undefined {
  return effectiveCode(getApiError(error))
}

/** True when the error carries this exact API error code. */
export function hasErrorCode(error: unknown, code: ErrorCode): boolean {
  return getErrorCode(error) === code
}

/** Invalid fields as `{ field: message }`, ready to feed React Hook Form's `setError`. */
export function getFieldErrors(error: unknown): Record<string, string> {
  return readFieldErrors(readDetails(getApiError(error)))
}

/* ------------------------------------------------------------- normalization */

export function normalizeApiError(error: unknown): NormalizedApiError {
  // Not `as const`: that would infer `readonly []` for `details`, which is not
  // assignable to the mutable `string[]` the interface declares.
  const base: Pick<NormalizedApiError, 'fieldErrors' | 'details' | 'cause'> = {
    fieldErrors: {},
    details: [],
    cause: error,
  }

  if (isCanceledError(error)) {
    return { ...base, kind: 'canceled', message: TRANSPORT_MESSAGES.canceled, retryable: false }
  }

  if (isTimeoutError(error)) {
    return { ...base, kind: 'timeout', message: TRANSPORT_MESSAGES.timeout, retryable: true }
  }

  if (isNetworkError(error)) {
    return { ...base, kind: 'network', message: TRANSPORT_MESSAGES.network, retryable: true }
  }

  const status = getErrorStatus(error)

  if (status !== undefined) {
    const body = getApiError(error)
    const details = readDetails(body)
    const isServerFault = status >= 500
    const code = effectiveCode(body)

    return {
      kind: isServerFault ? 'server' : 'client',
      status,
      code,
      // Frontend copy keyed by code. An unknown specific code falls back to the copy
      // for the generic status code it arrived under (e.g. CONFLICT), then to unknown.
      message:
        messageForCode(code) ?? messageForCode(body?.code) ?? TRANSPORT_MESSAGES.unknown,
      serverMessage: body?.message,
      fieldErrors: readFieldErrors(details),
      details,
      retryAfterSeconds: readRetryAfter(error),
      // Never auto-retry a 4xx: it will fail the same way.
      retryable: isServerFault,
      cause: error,
    }
  }

  return { ...base, kind: 'unknown', message: TRANSPORT_MESSAGES.unknown, retryable: true }
}

/** Convenience for render paths that only need the copy. */
export function getErrorMessage(error: unknown): string {
  return normalizeApiError(error).message
}
