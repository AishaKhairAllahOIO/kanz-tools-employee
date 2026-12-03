import { useMutation } from '@tanstack/react-query'

import type { PasswordResetResult } from '@/shared/types/api'

import { authApi } from '../api'
import { usePasswordResetStore } from '../stores/passwordResetStore'
import type { ResetPasswordRequest } from '../types'

/**
 * Set a new password using the reset grant.
 *
 * Deliberately does NOT create a session: the endpoint returns only how many refresh
 * sessions it revoked, and the employee signs in with the new password afterwards.
 * A successful reset signs the account out of every device.
 *
 * The in-memory reset state is cleared on success so the spent grant cannot be
 * replayed from this tab.
 *
 * Failures to handle by code: RESET_TOKEN_INVALID and PASSWORD_MISMATCH (422),
 * RATE_LIMITED (429).
 */
export function useResetPassword() {
  const clearReset = usePasswordResetStore((state) => state.clearReset)

  return useMutation<PasswordResetResult, unknown, ResetPasswordRequest>({
    mutationFn: (payload) => authApi.resetPassword(payload),
    onSuccess: () => {
      clearReset()
    },
  })
}
