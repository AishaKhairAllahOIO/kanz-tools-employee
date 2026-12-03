import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'

import { paths } from '@/shared/config/paths'

import { AuthPageLayout } from '../components/AuthPageLayout'
import { AuthSubmitButton } from '../components/AuthSubmitButton'
import { FormErrorAlert } from '../components/FormErrorAlert'
import { FormField } from '../components/FormField'
import { useForgotPassword } from '../hooks/useForgotPassword'
import {
  applyServerFieldErrors,
  isFieldOnlyValidationError,
  toFormErrorDisplay,
} from '../lib/formErrors'
import type { FormErrorDisplay } from '../lib/formErrors'
import { forgotPasswordSchema } from '../schemas/authSchemas'
import type { ForgotPasswordFormValues } from '../schemas/authSchemas'

/**
 * Step 1 of password reset: request an OTP.
 *
 * This screen is not in the design set; it follows the same frame as the three that
 * are, so the flow stays visually continuous.
 *
 * The API answers generically and never discloses whether the phone is registered, so
 * this screen must not either: a success simply means "if that number has an account,
 * a code is on its way".
 */

const KNOWN_FIELDS = ['phone'] as const

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const forgotPassword = useForgotPassword()
  const [formError, setFormError] = useState<FormErrorDisplay | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onTouched',
    defaultValues: { phone: '' },
  })

  const isPending = forgotPassword.isPending || isSubmitting

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)

    try {
      await forgotPassword.mutateAsync(values)
      await navigate(paths.forgotPasswordVerifyOtp, { replace: true })
    } catch (error) {
      const unmatched = applyServerFieldErrors(error, setError, KNOWN_FIELDS)
      if (isFieldOnlyValidationError(error, unmatched)) return
      setFormError(toFormErrorDisplay(error))
    }
  })

  return (
    <AuthPageLayout
      hero="helmet"
      title="استعادة كلمة المرور"
      description="أدخل رقم موبايلك وسنرسل رمز تحقق مكوّناً من ٦ أرقام إذا كان الرقم مسجّلاً."
      footer={
        <Link to={paths.login} className="font-medium text-primary hover:underline hover:underline-offset-4">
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
          label="رقم الموبايل"
          type="tel"
          inputMode="tel"
          autoComplete="username"
          dir="ltr"
          placeholder="+963912345678"
          error={errors.phone?.message}
          disabled={isPending}
          {...register('phone')}
        />

        <AuthSubmitButton type="submit" disabled={isPending} className="mt-2">
          {isPending ? 'جارٍ الإرسال…' : 'إرسال رمز التحقق'}
        </AuthSubmitButton>
      </form>
    </AuthPageLayout>
  )
}
