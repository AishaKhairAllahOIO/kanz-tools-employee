import { useMutation } from '@tanstack/react-query'

import type { OtpIssuance } from '@/shared/types/api'

import { authApi } from '../api'
import { usePasswordResetStore } from '../stores/passwordResetStore'
import type { ResendOtpRequest } from '../types'

/**
 * Resend the password-reset OTP.
 *
 * `purpose` is pinned to PASSWORD_RESET by the request type. REGISTER is never sent
 * from the Employee app: employee accounts are created by an administrator.
 *
 * The refreshed cooldown comes from the response and drives the countdown.
 */
export function useResendOtp() {
  const updateOtpDelivery = usePasswordResetStore((state) => state.updateOtpDelivery)

  return useMutation<OtpIssuance, unknown, ResendOtpRequest>({
    mutationFn: (payload) => authApi.resendPasswordResetOtp(payload),
    onSuccess: (response) => {
      updateOtpDelivery({
        otpExpiresIn: response.expiresIn,
        resendAvailableIn: response.resendAvailableIn,
      })
    },
  })
}
