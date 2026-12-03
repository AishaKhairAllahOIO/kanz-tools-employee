import type { AccountProfile } from '@/shared/types/api'

/**
 * The account the mock serves.
 *
 * Keyed by user id so it matches whichever seeded account signed in: the mock login
 * puts that id in the token's `sub`, and the mock account endpoint reads it back.
 *
 * Values mirror `src/database/seeds/development-accounts.ts`.
 */
export const MOCK_PROFILES: Record<string, AccountProfile> = {
  'ced7241b-023d-4b98-914e-1abf4b501004': {
    id: 'ced7241b-023d-4b98-914e-1abf4b501004',
    fullName: 'Development Delivery',
    phone: '+12025550104',
    status: 'ACTIVE',
    phoneVerifiedAt: '2026-01-01T00:00:00.000Z',
    provider: null,
  },
  'ced7241b-023d-4b98-914e-1abf4b501010': {
    id: 'ced7241b-023d-4b98-914e-1abf4b501010',
    fullName: 'Development Delivery Two',
    phone: '+12025550110',
    status: 'ACTIVE',
    phoneVerifiedAt: '2026-01-01T00:00:00.000Z',
    provider: null,
  },
}

/** Served when the signed-in id has no fixture, so the mock never 404s on itself. */
export const FALLBACK_PROFILE: AccountProfile = {
  id: '00000000-0000-4000-8000-000000000000',
  fullName: 'موظف تجريبي',
  phone: '+12025550000',
  status: 'ACTIVE',
  phoneVerifiedAt: '2026-01-01T00:00:00.000Z',
  provider: null,
}
