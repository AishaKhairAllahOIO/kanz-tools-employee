import type { AccessTokenClaims } from '@/shared/lib/accessToken'

/**
 * Mock accounts for the auth feature.
 *
 * Mirrors the backend's own development seed
 * (`src/database/seeds/development-accounts.ts`) so a screen behaves the same with
 * `VITE_USE_MOCK=true` as it does against a seeded database.
 *
 * Note that every seeded account carries CLIENT *in addition to* its real role — the
 * seed inserts `new Set(['CLIENT', account.role])`. The role gate must therefore test
 * membership, and the inactive account below exists so that path can be exercised.
 */

export interface MockAccount {
  userId: string
  phone: string
  fullName: string
  password: string
  roles: string[]
  permissions: string[]
  employeeId: string | null
  /** `false` reproduces a suspended account: login answers 403 ACCOUNT_DISABLED. */
  active: boolean
}

/** The permissions the employee endpoints require, from the controllers' decorators. */
export const EMPLOYEE_PERMISSIONS = [
  'employee.task.read',
  'employee.task.update',
  'condition_report.create',
  'condition_report.read',
] as const

/** Any seeded account works with the same development password. */
export const MOCK_PASSWORD = 'DevPassword123'

export const MOCK_ACCOUNTS: MockAccount[] = [
  {
    userId: 'ced7241b-023d-4b98-914e-1abf4b501004',
    phone: '+12025550104',
    fullName: 'Development Delivery',
    password: MOCK_PASSWORD,
    roles: ['CLIENT', 'EMPLOYEE'],
    permissions: [...EMPLOYEE_PERMISSIONS],
    employeeId: 'e1000000-0000-4000-8000-000000000004',
    active: true,
  },
  {
    userId: 'ced7241b-023d-4b98-914e-1abf4b501010',
    phone: '+12025550110',
    fullName: 'Development Delivery Two',
    password: MOCK_PASSWORD,
    roles: ['CLIENT', 'EMPLOYEE'],
    permissions: [...EMPLOYEE_PERMISSIONS],
    employeeId: 'e1000000-0000-4000-8000-000000000010',
    active: true,
  },
  {
    // A CLIENT with no employee profile: exercises the "not an employee" rejection.
    userId: 'ced7241b-023d-4b98-914e-1abf4b501001',
    phone: '+12025550101',
    fullName: 'Development Client',
    password: MOCK_PASSWORD,
    roles: ['CLIENT'],
    permissions: [],
    employeeId: null,
    active: true,
  },
  {
    // Suspended: exercises ACCOUNT_DISABLED.
    userId: 'ced7241b-023d-4b98-914e-1abf4b501006',
    phone: '+12025550106',
    fullName: 'Development Support',
    password: MOCK_PASSWORD,
    roles: ['CLIENT', 'EMPLOYEE'],
    permissions: [...EMPLOYEE_PERMISSIONS],
    employeeId: 'e1000000-0000-4000-8000-000000000006',
    active: false,
  },
]

export function findMockAccountByPhone(phone: string): MockAccount | undefined {
  const trimmed = phone.trim()
  return MOCK_ACCOUNTS.find((account) => account.phone === trimmed)
}

export function findMockAccountByUserId(userId: string): MockAccount | undefined {
  return MOCK_ACCOUNTS.find((account) => account.userId === userId)
}

export function claimsForAccount(account: MockAccount): AccessTokenClaims {
  return {
    sub: account.userId,
    roles: account.roles,
    permissions: account.permissions,
    employeeId: account.employeeId,
  }
}

/** The OTP every mock challenge accepts. Six digits, as the contract requires. */
export const MOCK_OTP = '123456'

/** Seconds, matching the backend's `.env.example` defaults. */
export const MOCK_OTP_EXPIRES_IN = 300
export const MOCK_RESEND_COOLDOWN = 60
export const MOCK_ACCESS_EXPIRES_IN = 900
export const MOCK_REFRESH_EXPIRES_IN = 604_800
