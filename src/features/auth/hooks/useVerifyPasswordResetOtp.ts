import { useMutation } from '@tanstack/react-query'

import type { ResetGrant } from '@/shared/types/api'

import { authApi } from '../api'
import { usePasswordResetStore } from '../stores/passwordResetStore'
import type { VerifyOtpRequest } from '../types'

/**
 * Verify the password-reset OTP.
 *
 * Success yields a reset grant, NOT a session: the employee is still signed out and
 * must sign in after changing the password.
 *
 * The grant is held in memory only (see passwordResetStore) and is never persisted,
 * logged or placed in a URL.
 *
 * Failures to handle by code: OTP_INVALID / OTP_EXPIRED / OTP_ALREADY_USED (422) and
 * OTP_ATTEMPTS_EXCEEDED (429, with Retry-After).
 */
export function useVerifyPasswordResetOtp() {
  const setResetToken = usePasswordResetStore((state) => state.setResetToken)

  return useMutation<ResetGrant, unknown, VerifyOtpRequest>({
    mutationFn: (payload) => authApi.verifyPasswordResetOtp(payload),
    onSuccess: (response) => {
      setResetToken(response.resetToken)
    },
  })
}
