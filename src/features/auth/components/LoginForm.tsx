import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import { paths } from '@/shared/config/paths'
import { safeRedirect } from '@/shared/lib/safeRedirect'

import { useLogin } from '../hooks/useLogin'
import {
  applyServerFieldErrors,
  isFieldOnlyValidationError,
  toFormErrorDisplay,
} from '../lib/formErrors'
import type { FormErrorDisplay } from '../lib/formErrors'
import { loginSchema } from '../schemas/authSchemas'
import type { LoginFormValues } from '../schemas/authSchemas'

import { AuthSubmitButton } from './AuthSubmitButton'
import { FormErrorAlert } from './FormErrorAlert'
import { FormField } from './FormField'

/**
 * The login form.
 *
 * Phone + password only: those are the two fields `LoginRequest` defines, and the
 * schema rejects unknown properties, so nothing else may be added here.
 *
 * The design shows a "create an account" link beneath this form. It is deliberately
 * absent: employee accounts are provisioned by an administrator, and there is no
 * registration endpoint an employee could reach.
 */

/** Login phrases these codes around the two fields it has. */
const LOGIN_ERROR_OVERRIDES: Record<string, string> = {
  INVALID_CREDENTIALS: 'رقم الهاتف أو كلمة المرور غير صحيحة.',
  PHONE_NOT_VERIFIED: 'الحساب غير موثّق. راجع الإدارة لتوثيق رقم الهاتف.',
  ACCOUNT_DISABLED: 'الحساب معطّل. راجع الإدارة.',
  TOO_MANY_REQUESTS: 'محاولات تسجيل دخول كثيرة. انتظر قليلاً ثم حاول مجدداً.',
}

const KNOWN_FIELDS = ['phone', 'password'] as const

export function LoginForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const login = useLogin()

  const [formError, setFormError] = useState<FormErrorDisplay | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { phone: '', password: '' },
  })

  const isPending = login.isPending || isSubmitting

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)

    try {
      await login.mutateAsync(values)

      // Only a same-origin relative path is ever honoured.
      const target = safeRedirect(searchParams.get('redirect'), paths.root)
      await navigate(target, { replace: true })
    } catch (error) {
      const unmatched = applyServerFieldErrors(error, setError, KNOWN_FIELDS)

      // Inline field messages already explain a pure validation failure.
      if (isFieldOnlyValidationError(error, unmatched)) return

      setFormError(toFormErrorDisplay(error, LOGIN_ERROR_OVERRIDES))
    }
  })

  return (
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

      <div className="flex flex-col gap-1.5">
        <FormField
          label="كلمة السر"
          type="password"
          revealable
          autoComplete="current-password"
          error={errors.password?.message}
          disabled={isPending}
          {...register('password')}
        />

        <Link
          to={paths.forgotPassword}
          className="self-start text-sm font-medium text-primary hover:underline hover:underline-offset-4"
        >
          نسيت كلمة المرور
        </Link>
      </div>

      <AuthSubmitButton type="submit" disabled={isPending} className="mt-2">
        {isPending ? 'جارٍ تسجيل الدخول…' : 'تسجيل الدخول'}
      </AuthSubmitButton>
    </form>
  )
}
