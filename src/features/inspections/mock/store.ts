import { AxiosError, AxiosHeaders } from 'axios'

import type { ConditionFindings, ConditionInspection } from '../types'

import { MOCK_INSPECTIONS } from './data'

/**
 * The mock's in-memory inspection table.
 *
 * It lives in its own module — not inside `api.mock.ts` — because two mocks write to
 * it: this feature's `createInspection`, and the workflow mock's `return-pickup`,
 * which on the real backend creates the RETURN report as part of the same call.
 * Sharing one array is what keeps the two features telling the same story.
 *
 * Resets on reload, like all mock state.
 */
const reports: ConditionInspection[] = [...MOCK_INSPECTIONS]

function validationError(): AxiosError {
  const headers = new AxiosHeaders()
  const config = { headers } as never

  return new AxiosError('Condition findings are inconsistent', '400', config, null, {
    status: 400,
    statusText: '',
    headers,
    config,
    data: {
      error: {
        code: 'CONDITION_FINDINGS_CONFLICT',
        message: 'Condition findings are inconsistent',
        details: null,
      },
    },
  })
}

export const inspectionMockStore = {
  all(): ConditionInspection[] {
    return reports.map((report) => ({ ...report }))
  },

  forOrder(orderId: string): ConditionInspection[] {
    return reports
      .filter((row) => row.orderId === orderId)
      .sort((left, right) => left.inspectedAt.localeCompare(right.inspectedAt))
      .map((row) => ({ ...row }))
  },

  find(inspectionId: string): ConditionInspection | undefined {
    const found = reports.find((row) => row.id === inspectionId)
    return found ? { ...found } : undefined
  },

  has(orderItemId: string, stage: ConditionInspection['stage']): boolean {
    return reports.some((row) => row.orderItemId === orderItemId && row.stage === stage)
  },

  add(report: ConditionInspection): ConditionInspection {
    reports.push(report)
    return { ...report }
  },

  /**
   * Mirrors `ConditionReportsService.findings()`: no blank entry, GOOD carries no
   * findings, DAMAGED carries at least one damage entry. Returns the trimmed lists, or
   * throws the same 400 the service does.
   */
  assertFindingsConsistent(payload: ConditionFindings) {
    const damage = (payload.damageFindings ?? []).map((text) => text.trim())
    const missing = (payload.missingComponents ?? []).map((text) => text.trim())

    const hasBlank = [...damage, ...missing].some((text) => !text)
    const soundWithFindings =
      payload.conditionGrade === 'GOOD' && (damage.length > 0 || missing.length > 0)
    const damagedWithoutDamage = payload.conditionGrade === 'DAMAGED' && damage.length === 0

    if (hasBlank || soundWithFindings || damagedWithoutDamage) throw validationError()

    return { damage, missing }
  },
}
