import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate } from 'react-router-dom'

import { paths } from '@/shared/config/paths'

import { AuthPageLayout } from '../components/AuthPageLayout'
import { AuthSubmitButton } from '../components/AuthSubmitButton'
import { FormErrorAlert } from '../components/FormErrorAlert'
import { FormField } from '../components/FormField'
import { useResetPassword } from '../hooks/useResetPassword'
import {
  applyServerFieldErrors,
  isFieldOnlyValidationError,
  toFormErrorDisplay,
} from '../lib/formErrors'
import type { FormErrorDisplay } from '../lib/formErrors'
import { resetPasswordFormSchema } from '../schemas/authSchemas'
import type { ResetPasswordFormValues } from '../schemas/authSchemas'
import { usePasswordResetStore } from '../stores/passwordResetStore'

/**
 * Step 3 of password reset: set the new password.
 *
 * The reset grant comes from the in-memory store. It is not a session token and it is
 * spent on this one request; no session is created here, so the employee signs in
 * afterwards with the new password.
 *
 * A successful reset revokes every refresh session the account holds, so any other
 * device it was signed in on is signed out too. The success copy says so.
 */

const KNOWN_FIELDS = ['password', 'passwordConfirmation'] as const

const RESET_ERROR_OVERRIDES: Record<string, string> = {
  RESET_TOKEN_INVALID: 'انتهت صلاحية رمز إعادة التعيين. ابدأ عملية الاستعادة من جديد.',
  PASSWORD_MISMATCH: 'كلمتا السر غير متطابقتين.',
}

export function ResetPasswordPage() {
  const resetToken = usePasswordResetStore((state) => state.resetToken)
  const resetPassword = useResetPassword()

  const [formError, setFormError] = useState<FormErrorDisplay | null>(null)
  const [isDone, setIsDone] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    mode: 'onTouched',
    defaultValues: { password: '', passwordConfirmation: '' },
  })

  // The success screen must survive `clearReset()` wiping the token.
  if (!resetToken && !isDone) {
    return <Navigate to={paths.forgotPassword} replace />
  }

  const isPending = resetPassword.isPending || isSubmitting

  const onSubmit = handleSubmit(async (values) => {
    if (!resetToken) return
    setFormError(null)

    try {
      await resetPassword.mutateAsync({
        resetToken,
        password: values.password,
        passwordConfirmation: values.passwordConfirmation,
      })
      setIsDone(true)
    } catch (error) {
      const unmatched = applyServerFieldErrors(error, setError, KNOWN_FIELDS)
      if (isFieldOnlyValidationError(error, unmatched)) return
      setFormError(toFormErrorDisplay(error, RESET_ERROR_OVERRIDES))
    }
  })

  if (isDone) {
    return (
      <AuthPageLayout hero="jacket" title="تم تغيير كلمة السر">
        <div
          role="status"
          className="rounded-lg border border-success/30 bg-success/5 p-4 text-center text-sm text-success"
        >
          تم تعيين كلمة السر الجديدة بنجاح. تم تسجيل الخروج من كل الأجهزة الأخرى، ويمكنك الآن
          تسجيل الدخول.
        </div>

        <Link
          to={paths.login}
          className="mt-5 flex min-h-11 items-center justify-center rounded-lg bg-primary px-8 text-base font-semibold text-white transition-colors hover:bg-primary/90"
        >
          الانتقال إلى تسجيل الدخول
        </Link>
      </AuthPageLayout>
    )
  }

  return (
    <AuthPageLayout
      hero="jacket"
      title="إنشاء كلمة مرور جديدة"
      footer={
        <Link
          to={paths.login}
          className="font-medium text-primary hover:underline hover:underline-offset-4"
        >
          العودة إلى تسجيل الدخول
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

        <FormField
          label="كلمة السر الجديدة"
          type="password"
          revealable
          autoComplete="new-password"
          hint="١٢ خانة على الأقل."
          error={errors.password?.message}
          disabled={isPending}
          {...register('password')}
        />

        <FormField
          label="تأكيد كلمة السر"
          type="password"
          revealable
          autoComplete="new-password"
          error={errors.passwordConfirmation?.message}
          disabled={isPending}
          {...register('passwordConfirmation')}
        />

        <AuthSubmitButton type="submit" disabled={isPending} className="mt-2">
          {isPending ? 'جارٍ الحفظ…' : 'تأكيد'}
        </AuthSubmitButton>
      </form>
    </AuthPageLayout>
  )
}
