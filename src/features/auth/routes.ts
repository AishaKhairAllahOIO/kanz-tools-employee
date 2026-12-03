import { createElement } from 'react'
import type { RouteObject } from 'react-router-dom'

import { paths } from '@/shared/config/paths'
import { lazyPage } from '@/shared/lib/lazyPage'

import { PublicOnly } from './components/PublicOnly'

/**
 * Routes owned by the "auth" feature — EMP-1.
 *
 * All four are guest-only, so they are grouped under a single `PublicOnly` layout
 * route rather than repeating the guard per entry.
 *
 * Pages are lazy and exposed through `lazyPage`, which also gives each one a
 * `.preload()`. The page modules themselves are never re-exported from `index.ts`:
 * that would pull them into the main bundle and defeat the splitting.
 *
 * The "app" layer mounts this array; it never defines these routes itself.
 */

export const LoginPage = lazyPage(() => import('./pages/LoginPage'), (m) => m.LoginPage)

export const ForgotPasswordPage = lazyPage(
  () => import('./pages/ForgotPasswordPage'),
  (m) => m.ForgotPasswordPage,
)

export const VerifyPasswordResetOtpPage = lazyPage(
  () => import('./pages/VerifyPasswordResetOtpPage'),
  (m) => m.VerifyPasswordResetOtpPage,
)

export const ResetPasswordPage = lazyPage(
  () => import('./pages/ResetPasswordPage'),
  (m) => m.ResetPasswordPage,
)

export const authRoutes: RouteObject[] = [
  {
    element: createElement(PublicOnly),
    children: [
      { path: paths.login, element: createElement(LoginPage) },
      { path: paths.forgotPassword, element: createElement(ForgotPasswordPage) },
      {
        path: paths.forgotPasswordVerifyOtp,
        element: createElement(VerifyPasswordResetOtpPage),
      },
      { path: paths.resetPassword, element: createElement(ResetPasswordPage) },
    ],
  },
]
