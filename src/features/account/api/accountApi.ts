import { apiClient } from '@/shared/api/client'
import type { AccountProfile, SuccessEnvelope } from '@/shared/types/api'

import type { UpdateProfileRequest } from '../types'

/**
 * Account endpoint functions — the real implementation.
 *
 * `AccountController` carries no `@Roles` decorator, so these are available to any
 * authenticated account, an Employee included. This is where the employee's name and
 * phone come from: the login response carries no profile at all.
 *
 * What this endpoint does NOT return is `roles`. Role gating reads the access
 * token's claims instead — see `shared/lib/accessToken.ts`.
 *
 * Nothing imports this file directly except `api/index.ts`.
 */

const ACCOUNT_PATHS = {
  me: '/account/me',
} as const

/** `GET /account/me`. Requires a bearer token. */
export async function getMe(): Promise<AccountProfile> {
  const { data } = await apiClient.get<SuccessEnvelope<AccountProfile>>(ACCOUNT_PATHS.me)
  return data.data
}

/** `PATCH /account/me`. Returns the updated profile. */
export async function updateMe(payload: UpdateProfileRequest): Promise<AccountProfile> {
  const { data } = await apiClient.patch<SuccessEnvelope<AccountProfile>>(
    ACCOUNT_PATHS.me,
    payload,
  )
  return data.data
}
