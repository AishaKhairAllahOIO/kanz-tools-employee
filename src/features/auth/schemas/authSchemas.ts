import { z } from 'zod'

/**
 * Auth form schemas.
 *
 * Every rule below is taken from the backend DTOs in `src/modules/auth/dto/auth.dto.ts`
 * and the `working-openapi.ts` schemas. Nothing is invented: client validation exists
 * for fast feedback, and the server remains authoritative.
 *
 * Contract-confirmed constraints:
 *   phone                 `^\+[1-9]\d{7,14}$`, trimmed before validation
 *   login password        minLength 1, maxLength 72 (NO 12-character minimum)
 *   otp                   `^\d{6}$`
 *   new password          minLength 12, at most 72 UTF-8 BYTES
 *   passwordConfirmation  same rule, must equal the password
 *   resetToken            `^[A-Za-z0-9_-]{64}$`
 *   refreshToken          `^[A-Za-z0-9_-]{64}$`
 *   resend purpose        REGISTER | PASSWORD_RESET (this app sends PASSWORD_RESET only)
 */

/** E.164: a plus sign, a non-zero first digit, then 7 to 14 more. */
const PHONE_PATTERN = /^\+[1-9]\d{7,14}$/
/** The backend's opaque credential format — not a JWT. */
const OPAQUE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{64}$/

const LOGIN_PASSWORD_MAX = 72
const NEW_PASSWORD_MIN = 12
/** `@IsByteLength(1, 72)` counts UTF-8 bytes, which Arabic characters spend 2 of. */
const PASSWORD_MAX_BYTES = 72

const phone = z
  .string()
  .trim()
  .min(1, 'رقم الموبايل مطلوب.')
  .regex(PHONE_PATTERN, 'أدخل رقم موبايل بصيغة دولية، مثل ‎+963912345678.')

/** Mirrors `@IsByteLength(1, 72)`: the limit is bytes on the wire, not characters. */
const withinPasswordByteLimit = (value: string) =>
  new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES

const BYTE_LIMIT_MESSAGE = 'كلمة السر طويلة جداً. اختر كلمة أقصر.'

export const loginSchema = z.object({
  phone,
  password: z
    .string()
    .min(1, 'كلمة السر مطلوبة.')
    .max(LOGIN_PASSWORD_MAX, `كلمة السر يجب ألا تتجاوز ${LOGIN_PASSWORD_MAX} خانة.`),
})

export const forgotPasswordSchema = z.object({ phone })

export const verifyOtpSchema = z.object({
  phone,
  otp: z
    .string()
    .trim()
    .min(1, 'رمز التحقق مطلوب.')
    .regex(/^\d{6}$/, 'رمز التحقق يتكوّن من ٦ أرقام.'),
})

export const resendOtpSchema = z.object({
  phone,
  purpose: z.literal('PASSWORD_RESET'),
})

const newPassword = z
  .string()
  .min(1, 'كلمة السر الجديدة مطلوبة.')
  .min(NEW_PASSWORD_MIN, `كلمة السر يجب أن تكون ${NEW_PASSWORD_MIN} خانة على الأقل.`)
  .refine(withinPasswordByteLimit, BYTE_LIMIT_MESSAGE)

const passwordConfirmation = z
  .string()
  .min(1, 'تأكيد كلمة السر مطلوب.')
  .refine(withinPasswordByteLimit, BYTE_LIMIT_MESSAGE)

const passwordsMatch = {
  check: (values: { password: string; passwordConfirmation: string }) =>
    values.password === values.passwordConfirmation,
  options: {
    message: 'كلمتا السر غير متطابقتين.',
    path: ['passwordConfirmation'],
  },
}

/** Full request body, including the grant the API requires. */
export const resetPasswordSchema = z
  .object({
    resetToken: z.string().regex(OPAQUE_TOKEN_PATTERN),
    password: newPassword,
    passwordConfirmation,
  })
  .refine(passwordsMatch.check, passwordsMatch.options)

export const refreshTokenSchema = z.object({
  refreshToken: z.string().regex(OPAQUE_TOKEN_PATTERN),
})

export const logoutSchema = z.object({
  refreshToken: z.string().regex(OPAQUE_TOKEN_PATTERN).optional(),
})

/** The form excludes `resetToken`, which comes from the in-memory store, never a field. */
export const resetPasswordFormSchema = z
  .object({ password: newPassword, passwordConfirmation })
  .refine(passwordsMatch.check, passwordsMatch.options)

/** The OTP form shows only the code; the phone comes from the in-memory store. */
export const verifyOtpFormSchema = z.object({
  otp: verifyOtpSchema.shape.otp,
})

export type LoginFormValues = z.infer<typeof loginSchema>
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>
export type VerifyOtpFormValues = z.infer<typeof verifyOtpFormSchema>
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>
