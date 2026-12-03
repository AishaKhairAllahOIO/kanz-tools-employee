import { create } from 'zustand'

/**
 * Password-reset flow state — EMP-1.
 *
 * Carries `phone` and `resetToken` across the three reset pages.
 *
 * ## Deliberately in memory only
 *
 * NOT persisted, NOT in the URL, NOT in localStorage or sessionStorage, never logged.
 * `resetToken` authorizes a password change: writing it to storage would leave a
 * credential behind on a shared phone, and putting it in the URL would leak it through
 * history, referrers and screenshots.
 *
 * The cost is that a page reload loses it. That is handled, not worked around: the
 * OTP and reset pages redirect back to `/forgot-password` when their prerequisite is
 * missing, so the employee restarts a flow that takes seconds.
 *
 * It lives in `features/auth` rather than `shared` because nothing outside this
 * feature may touch it.
 */

interface PasswordResetState {
  /** The phone the OTP was sent to. Needed by verify and resend. */
  phone: string | null
  /** Issued by verify-otp. Spends on a single `POST /auth/reset-password`. */
  resetToken: string | null
  /** OTP lifetime in seconds, as reported by the API. */
  otpExpiresIn: number | null
  /** Resend cooldown in seconds, as reported by the API. */
  resendAvailableIn: number | null

  startReset: (input: { phone: string; otpExpiresIn: number; resendAvailableIn: number }) => void
  updateOtpDelivery: (input: { otpExpiresIn: number; resendAvailableIn: number }) => void
  setResetToken: (resetToken: string) => void
  clearReset: () => void
}

const emptyReset = {
  phone: null,
  resetToken: null,
  otpExpiresIn: null,
  resendAvailableIn: null,
} as const

export const usePasswordResetStore = create<PasswordResetState>()((set) => ({
  ...emptyReset,

  startReset: ({ phone, otpExpiresIn, resendAvailableIn }) =>
    set({ phone, otpExpiresIn, resendAvailableIn, resetToken: null }),

  updateOtpDelivery: ({ otpExpiresIn, resendAvailableIn }) =>
    set({ otpExpiresIn, resendAvailableIn }),

  setResetToken: (resetToken) => set({ resetToken }),

  clearReset: () => set({ ...emptyReset }),
}))
