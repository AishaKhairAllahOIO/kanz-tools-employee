import { AxiosError, AxiosHeaders } from 'axios'

import type { ConditionInspection, CreateInspectionRequest } from '../types'

import {
  MOCK_ACTOR_USER_ID,
  MOCK_EMPLOYEE_ID,
  MOCK_INSPECTABLE_ITEM_IDS,
  MOCK_SCOPED_ORDER_IDS,
} from './data'
import { inspectionMockStore } from './store'

/**
 * Condition-inspection endpoints, served from memory.
 *
 * Same function names, same signatures, same return types as `inspectionsApi.ts`.
 *
 * The three service rules are enforced here, not just in the form, so a UI bug that
 * lets an invalid combination through still fails the same way it would against the
 * real backend. Likewise the custody window and the one-per-item-per-stage rule —
 * a mock that accepts everything would hide exactly the branches worth testing.
 */

function delay(): Promise<void> {
  const ms = 150 + Math.random() * 250
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function apiError(status: number, code: string, message: string) {
  const headers = new AxiosHeaders()
  const config = { headers } as never

  return new AxiosError(message, String(status), config, null, {
    status,
    statusText: '',
    headers,
    config,
    data: { error: { code, message, details: null } },
  })
}

export async function createInspection(
  orderId: string,
  orderItemId: string,
  payload: CreateInspectionRequest,
): Promise<ConditionInspection> {
  await delay()

  if (!MOCK_SCOPED_ORDER_IDS.has(orderId)) {
    throw apiError(404, 'ORDER_ITEM_NOT_FOUND', 'Order or item not found')
  }

  const { damage, missing } = inspectionMockStore.assertFindingsConsistent(payload)

  // One report per item per stage; there is no update endpoint.
  if (inspectionMockStore.has(orderItemId, payload.stage)) {
    throw apiError(409, 'CONDITION_REPORT_ALREADY_EXISTS', 'Condition report already exists')
  }

  // The real service also needs the unit in company custody and the task unstarted.
  if (!MOCK_INSPECTABLE_ITEM_IDS.has(orderItemId)) {
    throw apiError(409, 'PRE_DELIVERY_CUSTODY_REQUIRED', 'Pre-delivery custody prerequisite failed')
  }

  const now = new Date().toISOString()
  const created: ConditionInspection = {
    id: crypto.randomUUID(),
    orderId,
    orderItemId,
    // The real response reads this from the order item; the fixtures mirror the
    // task data, where each item's unit shares its numbering.
    unitId: orderItemId.replace('-1000-', '-2000-'),
    employeeId: MOCK_EMPLOYEE_ID,
    actorUserId: MOCK_ACTOR_USER_ID,
    stage: payload.stage,
    conditionGrade: payload.conditionGrade,
    damageFindings: damage,
    missingComponents: missing,
    conditionDescription: payload.conditionDescription?.trim() || null,
    notes: payload.notes?.trim() || null,
    pickupTaskId: null,
    insuranceDecision: null,
    inspectedAt: now,
    createdAt: now,
    evidence: [],
  }

  return inspectionMockStore.add(created)
}

export async function listOrderInspections(orderId: string): Promise<ConditionInspection[]> {
  await delay()

  // An order the employee has no task on is invisible, not empty.
  if (!MOCK_SCOPED_ORDER_IDS.has(orderId)) {
    throw apiError(404, 'ORDER_NOT_FOUND', 'Order not found')
  }

  return inspectionMockStore.forOrder(orderId)
}

export async function getInspection(inspectionId: string): Promise<ConditionInspection> {
  await delay()

  const found = inspectionMockStore.find(inspectionId)
  if (!found) throw apiError(404, 'CONDITION_REPORT_NOT_FOUND', 'Condition report not found')

  return found
}
