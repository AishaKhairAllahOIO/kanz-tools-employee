import axios from 'axios'

/**
 * Error normalization — EMP-0.
 *
 * UI code must never inspect an AxiosError directly. Everything goes through here.
 *
 * What this module deliberately does NOT do: read a server-provided `message`,
 * `code` or validation `details` array. The API error envelope is
 * TBD — API contract not available yet (question Q10). Until the backend confirms
 * the envelope, messages are derived from the HTTP status only, so nothing is
 * invented and nothing unsafe is shown to a user.
 */

/** Transport-level classification, independent of any response body shape. */
export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'canceled'
  | 'client'
  | 'server'
  | 'unknown'

export interface NormalizedApiError {
  kind: ApiErrorKind
  /** HTTP status, when the request reached the server and came back. */
  status?: number
  /** Safe, user-facing copy. Derived from the status — never from an unverified body. */
  message: string
  /** Whether offering a Retry button makes sense. Never true for a 4xx. */
  retryable: boolean
  /** The original error, for logging. Never render this. */
  cause: unknown
}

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

function messageForStatus(status: number): string {
  if (status === 401) return 'Your session is no longer valid. Please sign in again.'
  if (status === 403) return "You don't have access to this."
  if (status === 404) return "We couldn't find what you were looking for."
  if (status === 409) return 'This was changed somewhere else. Refresh and try again.'
  if (status === 429) return 'Too many requests. Please try again shortly.'
  if (status >= 500) return 'Something went wrong on our side.'
  return 'That request could not be completed.'
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (isCanceledError(error)) {
    return { kind: 'canceled', message: 'Request canceled.', retryable: false, cause: error }
  }

  if (isTimeoutError(error)) {
    return {
      kind: 'timeout',
      message: 'The request took too long. Check your connection and try again.',
      retryable: true,
      cause: error,
    }
  }

  if (isNetworkError(error)) {
    return {
      kind: 'network',
      message: "Can't reach the server. Check your connection and try again.",
      retryable: true,
      cause: error,
    }
  }

  const status = getErrorStatus(error)
  if (status !== undefined) {
    return {
      kind: status >= 500 ? 'server' : 'client',
      status,
      message: messageForStatus(status),
      // Never auto-retry a 4xx.
      retryable: status >= 500,
      cause: error,
    }
  }

  return { kind: 'unknown', message: 'Something went wrong.', retryable: true, cause: error }
}

/** Convenience for render paths that only need the copy. */
export function getErrorMessage(error: unknown): string {
  return normalizeApiError(error).message
}

// TODO(EMP-1): once Q10 confirms the error envelope, add `getApiError` (a structural
// type guard for the body), surface the server `message` where it is marked safe to
// display, and add `getFieldErrors` to map 400 validation details onto form fields.
