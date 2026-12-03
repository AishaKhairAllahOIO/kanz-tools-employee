import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { paths } from '@/shared/config/paths'
import { useCountdown } from '@/shared/lib/useCountdown'

import { AuthPageLayout } from '../components/AuthPageLayout'
import { AuthSubmitButton } from '../components/AuthSubmitButton'
import { FormErrorAlert } from '../components/FormErrorAlert'
import { OtpInput } from '../components/OtpInput'
import { useResendOtp } from '../hooks/useResendOtp'
import { useVerifyPasswordResetOtp } from '../hooks/useVerifyPasswordResetOtp'
import {
  applyServerFieldErrors,
  isFieldOnlyValidationError,
  toFormErrorDisplay,
} from '../lib/formErrors'
import type { FormErrorDisplay } from '../lib/formErrors'
import { verifyOtpFormSchema } from '../schemas/authSchemas'
import type { VerifyOtpFormValues } from '../schemas/authSchemas'
import { usePasswordResetStore } from '../stores/passwordResetStore'

/**
 * Step 2 of password reset: verify the OTP.
 *
 * The phone comes from the in-memory reset store, never from the URL. If it is gone —
 * a reload, or someone opening this URL directly — the flow restarts at step 1 rather
 * than asking for the number again out of context.
 *
 * The code is entered in the boxed control from the design, at the six digits the
 * contract requires. It is one form value, wired through `Controller`, so validation
 * and error display match every other field in the feature.
 */

const KNOWN_FIELDS = ['otp'] as const

/** Codes where the right next step is a fresh code, not another attempt. */
const OTP_ERROR_OVERRIDES: Record<string, string> = {
  OTP_INVALID: 'رمز التحقق غير صحيح. تأكّد من الرمز وحاول مجدداً.',
  OTP_EXPIRED: 'انتهت صلاحية رمز التحقق. اطلب رمزاً جديداً.',
  OTP_ALREADY_USED: 'تم استخدام هذا الرمز من قبل. اطلب رمزاً جديداً.',
  OTP_ATTEMPTS_EXCEEDED: 'تجاوزت عدد المحاولات المسموح بها. انتظر قليلاً ثم اطلب رمزاً جديداً.',
}

/** mm:ss, matching the countdown in the design. */
function formatCountdown(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function VerifyPasswordResetOtpPage() {
  const phone = usePasswordResetStore((state) => state.phone)
  const resendAvailableIn = usePasswordResetStore((state) => state.resendAvailableIn)

  const navigate = useNavigate()
  const verifyOtp = useVerifyPasswordResetOtp()
  const resendOtp = useResendOtp()

  const [formError, setFormError] = useState<FormErrorDisplay | null>(null)
  const [resendNotice, setResendNotice] = useState<string | null>(null)
  const { secondsLeft, isRunning, start } = useCountdown()

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VerifyOtpFormValues>({
    resolver: zodResolver(verifyOtpFormSchema),
    mode: 'onTouched',
    defaultValues: { otp: '' },
  })

  // Start the cooldown from whatever the API reported when the code was sent.
  useEffect(() => {
    if (resendAvailableIn && resendAvailableIn > 0) start(resendAvailableIn)
    // Only re-arm when the API hands us a new cooldown.
  }, [resendAvailableIn, start])

  // Reached without completing step 1 (direct link, or a reload cleared memory).
  if (!phone) {
    return <Navigate to={paths.forgotPassword} replace />
  }

  const isPending = verifyOtp.isPending || isSubmitting

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    setResendNotice(null)

    try {
      await verifyOtp.mutateAsync({ phone, otp: values.otp })
      await navigate(paths.resetPassword, { replace: true })
    } catch (error) {
      const unmatched = applyServerFieldErrors(error, setError, KNOWN_FIELDS)
      if (isFieldOnlyValidationError(error, unmatched)) return
      setFormError(toFormErrorDisplay(error, OTP_ERROR_OVERRIDES))
    }
  })

  const onResend = async () => {
    setFormError(null)
    setResendNotice(null)

    try {
      const response = await resendOtp.mutateAsync({ phone, purpose: 'PASSWORD_RESET' })
      start(response.resendAvailableIn)
      setResendNotice('تم إرسال رمز جديد.')
    } catch (error) {
      const display = toFormErrorDisplay(error, OTP_ERROR_OVERRIDES)
      // A 429 tells us exactly how long to wait; honour it in the countdown.
      if (display.retryAfterSeconds && display.retryAfterSeconds > 0) {
        start(display.retryAfterSeconds)
      }
      setFormError(display)
    }
  }

  const resendDisabled = isRunning || resendOtp.isPending || isPending

  return (
    <AuthPageLayout
      hero="helmet"
      title="رمز التأكد"
      description={
        <>
          أدخل الرمز المرسل على الرقم <span dir="ltr">{phone}</span>
        </>
      }
      footer={
        <Link
          to={paths.forgotPassword}
          className="font-medium text-primary hover:underline hover:underline-offset-4"
        >
          تغيير رقم الموبايل
        </Link>
      }
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError ? (
          <FormErrorAlert
            message={formError.message}
            retryAfterSeconds={formError.retryAfterSeconds}
          />
        ) : null}

        {resendNotice ? (
          <p
            role="status"
            className="rounded-lg border border-success/30 bg-success/5 p-3 text-start text-sm text-success"
          >
            {resendNotice}
          </p>
        ) : null}

        <Controller
          control={control}
          name="otp"
          render={({ field }) => (
            <OtpInput
              label="رمز التحقق"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              disabled={isPending}
              invalid={Boolean(errors.otp)}
              describedBy={errors.otp ? 'otp-error' : undefined}
            />
          )}
        />

        {errors.otp ? (
          <p id="otp-error" className="text-center text-sm text-error">
            {errors.otp.message}
          </p>
        ) : null}

        <AuthSubmitButton type="submit" disabled={isPending} className="mt-2">
          {isPending ? 'جارٍ التحقق…' : 'تأكيد'}
        </AuthSubmitButton>

        {/* The design pairs the remaining time with the resend action on one line. */}
        <div className="flex items-center justify-center gap-2 text-sm">
          <span className="tabular-nums text-muted" dir="ltr">
            {formatCountdown(isRunning ? secondsLeft : 0)}
          </span>
          <span aria-hidden="true" className="text-border">
            |
          </span>
          <button
            type="button"
            onClick={() => void onResend()}
            disabled={resendDisabled}
            className="font-medium text-primary hover:underline hover:underline-offset-4 disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
          >
            {resendOtp.isPending ? 'جارٍ الإرسال…' : 'إعادة إرسال'}
          </button>
        </div>
      </form>
    </AuthPageLayout>
  )
}
