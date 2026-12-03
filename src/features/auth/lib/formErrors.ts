import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'

import { normalizeApiError } from '@/shared/api/errors'
import type { NormalizedApiError } from '@/shared/api/errors'

import { isEmployeeRoleError } from '../errors'

/**
 * Turning a thrown error into something a form can display.
 *
 * Components never inspect an Axios error; they call these.
 */

export interface FormErrorDisplay {
  message: string
  retryAfterSeconds?: number
}

/** The access-denied copy for a valid account that is not an Employee. */
const NOT_AN_EMPLOYEE_MESSAGE =
  'هذا الحساب ليس حساب موظف. استخدم حساب موظف للدخول إلى هذا التطبيق.'

/**
 * Field-level validation problems, mapped onto the form.
 *
 * The server's details are English class-validator sentences; `normalizeApiError`
 * keeps only the field each one names and pairs it with frontend copy. Only fields
 * the form actually owns are set — a detail naming an unknown field would otherwise
 * be swallowed silently, so the caller gets those back for the banner instead.
 *
 * @returns messages for details that did not match any known field.
 */
export function applyServerFieldErrors<TValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TValues>,
  knownFields: readonly Path<TValues>[],
): string[] {
  const { fieldErrors } = normalizeApiError(error)
  const unmatched: string[] = []

  for (const [field, message] of Object.entries(fieldErrors)) {
    if ((knownFields as readonly string[]).includes(field)) {
      setError(field as Path<TValues>, { type: 'server', message })
    } else {
      unmatched.push(message)
    }
  }

  return unmatched
}

/**
 * Banner content for a failed submit.
 *
 * `overrides` lets a screen phrase a code in its own context — for example login
 * phrasing INVALID_CREDENTIALS around the two fields it actually has.
 */
export function toFormErrorDisplay(
  error: unknown,
  overrides?: Partial<Record<string, string>>,
): FormErrorDisplay {
  // A client-side rejection, not an HTTP failure.
  if (isEmployeeRoleError(error)) {
    return { message: NOT_AN_EMPLOYEE_MESSAGE }
  }

  const normalized: NormalizedApiError = normalizeApiError(error)
  const override = normalized.code ? overrides?.[normalized.code] : undefined

  return {
    message: override ?? normalized.message,
    retryAfterSeconds: normalized.retryAfterSeconds,
  }
}

/**
 * True when the failure was purely field-level validation, so the banner can be
 * suppressed and the inline messages speak for themselves.
 */
export function isFieldOnlyValidationError(error: unknown, unmatched: string[]): boolean {
  const { code, fieldErrors } = normalizeApiError(error)
  return code === 'VALIDATION_ERROR' && Object.keys(fieldErrors).length > 0 && unmatched.length === 0
}
