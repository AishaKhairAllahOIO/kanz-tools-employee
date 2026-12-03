import { useSessionStore } from '@/shared/stores/sessionStore'
import type { AccountProfile } from '@/shared/types/api'

import type { UpdateProfileRequest } from '../types'

import { FALLBACK_PROFILE, MOCK_PROFILES } from './data'

/**
 * Account endpoints, served from memory.
 *
 * Same function names, same signatures, same return types as `accountApi.ts`.
 *
 * Which profile comes back is decided by the signed-in token's `sub`, exactly as the
 * real endpoint decides it from the bearer token — so signing in as a different
 * seeded account shows a different name without any extra wiring.
 */

function delay(): Promise<void> {
  const ms = 150 + Math.random() * 250
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Edits made in this page session, so a name change survives a refetch. */
const edits = new Map<string, AccountProfile>()

function currentProfile(): AccountProfile {
  const userId = useSessionStore.getState().claims?.sub ?? ''
  return edits.get(userId) ?? MOCK_PROFILES[userId] ?? FALLBACK_PROFILE
}

export async function getMe(): Promise<AccountProfile> {
  await delay()
  return currentProfile()
}

export async function updateMe(payload: UpdateProfileRequest): Promise<AccountProfile> {
  await delay()

  const current = currentProfile()
  // The server leaves the name unchanged when `fullName` is omitted or empty.
  const updated: AccountProfile = {
    ...current,
    fullName: payload.fullName?.trim() || current.fullName,
  }

  edits.set(updated.id, updated)
  return updated
}
