import { useMutation } from '@tanstack/react-query'

import type { OtpIssuance } from '@/shared/types/api'

import { authApi } from '../api'
import { usePasswordResetStore } from '../stores/passwordResetStore'
import type { ForgotPasswordRequest } from '../types'

/**
 * Request a password-reset OTP.
 *
 * The API answers generically and never reveals whether the phone is registered, so
 * the UI must not infer existence from a success response either.
 *
 * On success the phone and the API's own timings are kept in memory for the next two
 * pages. `expiresIn` / `resendAvailableIn` are read from the response, never assumed.
 */
export function useForgotPassword() {
  const startReset = usePasswordResetStore((state) => state.startReset)

  return useMutation<OtpIssuance, unknown, ForgotPasswordRequest>({
    mutationFn: (payload) => authApi.forgotPassword(payload),
    onSuccess: (response, variables) => {
      startReset({
        phone: variables.phone,
        otpExpiresIn: response.expiresIn,
        resendAvailableIn: response.resendAvailableIn,
      })
    },
  })
}
