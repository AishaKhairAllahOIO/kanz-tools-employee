import { AxiosError, AxiosHeaders } from 'axios'

import { inspectionMockStore } from '@/features/inspections'
import type { ConditionInspection } from '@/features/inspections'
import { taskMockStore } from '@/features/tasks'

import type {
  CompanyArrivalRequest,
  DispatchOrderRequest,
  HandoverOrderRequest,
  InsuranceSettlement,
  OutboundCommandResult,
  PaymentMethod,
  ReturnPickupRequest,
  ReturnUnitEvidence,
  SettleInsuranceRequest,
} from '../types'

/**
 * Workflow endpoints, served from memory.
 *
 * Same function names, signatures and return types as `workflowApi.ts`. The rules the
 * real services enforce are enforced here too, with the same error codes, so a UI bug
 * that lets an invalid command through still fails the way it would on the server.
 *
 * Errors follow what the backend actually sends: the HTTP-status code in `code` and
 * the specific code in `message` (see `effectiveCode` in `shared/api/errors.ts`).
 * Mocking it any other way would let the client's code matching drift unnoticed.
 *
 * Task rows live in the tasks feature's mock store and reports in the inspections
 * feature's, so a command here is visible in the lists those features serve.
 */

const MOCK_EMPLOYEE_ID = 'e1000000-0000-4000-8000-000000000004'
const MOCK_ACTOR_USER_ID = 'ced7241b-023d-4b98-914e-1abf4b501004'

/** Orders paid in cash, with their total. Everything else is "paid online". */
const CASH_ORDER_TOTALS: Record<string, string> = {
  'aaaaaaaa-0000-4000-8000-00000000000a': '145.05',
  'dddddddd-0000-4000-8000-00000000000d': '80.00',
}

const MOCK_INSURANCE_AMOUNT = '50000.00'

function delay(): Promise<void> {
  const ms = 150 + Math.random() * 250
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const STATUS_CODES: Record<number, string> = { 400: 'BAD_REQUEST', 404: 'NOT_FOUND', 409: 'CONFLICT' }

function apiError(status: 400 | 404 | 409, specificCode: string) {
  const headers = new AxiosHeaders()
  const config = { headers } as never

  return new AxiosError(specificCode, String(status), config, null, {
    status,
    statusText: '',
    headers,
    config,
    data: { error: { code: STATUS_CODES[status], message: specificCode, details: null } },
  })
}

/** Tasks the employee reported MISSING. The backend leaves them ASSIGNED, so we note it. */
const missingTaskIds = new Set<string>()

/* ----------------------------------------------------------------- outbound */

function outboundTasks(orderId: string) {
  const tasks = taskMockStore.byOrder(orderId, 'DELIVERY_TO_CLIENT').filter((t) => t.status !== 'CANCELLED')
  if (tasks.length === 0) throw apiError(404, 'ORDER_NOT_FOUND')
  return tasks
}

export async function dispatchOrder(
  orderId: string,
  payload: DispatchOrderRequest,
): Promise<OutboundCommandResult> {
  await delay()
  if (!payload.companyLocationId) throw apiError(400, 'COMPANY_LOCATION_REQUIRED')

  const tasks = outboundTasks(orderId)
  if (tasks.some((task) => task.status !== 'ASSIGNED')) {
    throw apiError(409, 'OUTBOUND_TRANSITION_CONFLICT')
  }

  const inspected = new Set(
    inspectionMockStore
      .forOrder(orderId)
      .filter((report) => report.stage === 'PRE_DELIVERY')
      .map((report) => report.orderItemId),
  )
  if (tasks.some((task) => !inspected.has(task.orderItemId))) {
    throw apiError(409, 'PRE_DELIVERY_INSPECTION_REQUIRED')
  }

  const now = new Date().toISOString()
  for (const task of tasks) taskMockStore.patch(task.id, { status: 'IN_PROGRESS', startedAt: now })

  return { orderId, status: 'SENT', taskIds: tasks.map((task) => task.id) }
}

export async function handoverOrder(
  orderId: string,
  payload: HandoverOrderRequest,
): Promise<OutboundCommandResult> {
  await delay()

  const tasks = outboundTasks(orderId)
  if (tasks.some((task) => task.status !== 'IN_PROGRESS')) {
    throw apiError(409, 'OUTBOUND_TRANSITION_CONFLICT')
  }

  const cashTotal = CASH_ORDER_TOTALS[orderId]
  const sentCash = payload.cashPaymentReceived !== undefined || payload.amount !== undefined

  if (cashTotal === undefined && sentCash) throw apiError(409, 'CASH_COLLECTION_NOT_APPLICABLE')
  if (cashTotal !== undefined) {
    const complete =
      payload.cashPaymentReceived === true &&
      payload.amount !== undefined &&
      Number(payload.amount) === Number(cashTotal)
    if (!complete) throw apiError(409, 'FULL_CASH_COLLECTION_REQUIRED')
  }

  const now = new Date().toISOString()
  for (const task of tasks) {
    taskMockStore.patch(task.id, { status: 'COMPLETED', completedAt: now, paymentStatus: 'PAID', amountDue: '0' })
  }

  return { orderId, status: 'RECEIVED', taskIds: tasks.map((task) => task.id) }
}

/* ------------------------------------------------------------------- return */

function returnTask(taskId: string) {
  const task = taskMockStore.get(taskId)
  if (!task || task.taskType !== 'RETURN_PICKUP' || task.assignedEmployeeId !== MOCK_EMPLOYEE_ID) {
    throw apiError(404, 'RETURN_TASK_NOT_FOUND')
  }
  return task
}

function evidence(
  task: { id: string; orderId: string; unitId: string },
  companyLocationId: string,
  eventType: ReturnUnitEvidence['eventType'],
): ReturnUnitEvidence {
  return {
    taskId: task.id,
    orderId: task.orderId,
    unitId: task.unitId,
    employeeId: MOCK_EMPLOYEE_ID,
    companyLocationId,
    eventType,
    actorUserId: MOCK_ACTOR_USER_ID,
    occurredAt: new Date().toISOString(),
  }
}

export async function returnPickup(
  taskId: string,
  payload: ReturnPickupRequest,
): Promise<ReturnUnitEvidence> {
  await delay()

  const task = returnTask(taskId)
  if (!payload.companyLocationId) throw apiError(400, 'COMPANY_LOCATION_REQUIRED')

  // The body shape rule: PICKED_UP needs the inspection, MISSING must not carry one.
  const hasInspection = 'inspection' in payload && payload.inspection !== undefined
  if ((payload.outcome === 'PICKED_UP') !== hasInspection) {
    throw apiError(400, 'RETURN_INSPECTION_OUTCOME_MISMATCH')
  }

  if (payload.unitId !== task.unitId) throw apiError(409, 'RETURN_UNIT_MISMATCH')
  if (task.status !== 'ASSIGNED' || missingTaskIds.has(taskId)) {
    throw apiError(409, 'RETURN_PICKUP_CONFLICT')
  }

  if (payload.outcome === 'MISSING') {
    missingTaskIds.add(taskId)
    return evidence(task, payload.companyLocationId, 'MISSING')
  }

  const { damage, missing } = inspectionMockStore.assertFindingsConsistent(payload.inspection)
  const now = new Date().toISOString()
  const report: ConditionInspection = {
    id: crypto.randomUUID(),
    orderId: task.orderId,
    orderItemId: task.orderItemId,
    unitId: task.unitId,
    employeeId: MOCK_EMPLOYEE_ID,
    actorUserId: MOCK_ACTOR_USER_ID,
    stage: 'RETURN',
    conditionGrade: payload.inspection.conditionGrade,
    damageFindings: damage,
    missingComponents: missing,
    conditionDescription: payload.inspection.conditionDescription?.trim() || null,
    notes: payload.inspection.notes?.trim() || null,
    pickupTaskId: task.id,
    insuranceDecision: payload.inspection.insuranceDecision,
    inspectedAt: now,
    createdAt: now,
    evidence: [],
  }
  inspectionMockStore.add(report)
  taskMockStore.patch(task.id, { status: 'IN_PROGRESS', startedAt: now })

  return evidence(task, payload.companyLocationId, 'PICKED_UP')
}

export async function companyArrival(
  taskId: string,
  payload: CompanyArrivalRequest,
): Promise<ReturnUnitEvidence> {
  await delay()

  const task = returnTask(taskId)
  if (!payload.companyLocationId) throw apiError(400, 'COMPANY_LOCATION_REQUIRED')
  if (payload.unitId !== task.unitId) throw apiError(409, 'RETURN_UNIT_MISMATCH')
  if (task.status === 'COMPLETED') throw apiError(409, 'RETURN_EVENT_ALREADY_RECORDED')
  if (task.status !== 'IN_PROGRESS') throw apiError(409, 'RETURN_PICKUP_REQUIRED')

  taskMockStore.patch(task.id, { status: 'COMPLETED', completedAt: new Date().toISOString() })
  return evidence(task, payload.companyLocationId, 'EMPLOYEE_RECEIVED')
}

/* --------------------------------------------------------------- settlement */

interface StoredSettlement {
  bodyHash: string
  result: InsuranceSettlement
}

const settlementsByKey = new Map<string, StoredSettlement>()
const settledItemIds = new Set<string>()

export async function settleInsurance(
  orderId: string,
  orderItemId: string,
  payload: SettleInsuranceRequest,
  idempotencyKey: string,
): Promise<InsuranceSettlement> {
  await delay()

  if (!idempotencyKey) throw apiError(400, 'IDEMPOTENCY_KEY_REQUIRED')

  const bodyHash = JSON.stringify([orderId, orderItemId, payload])
  const replay = settlementsByKey.get(idempotencyKey)
  if (replay) {
    if (replay.bodyHash !== bodyHash) throw apiError(409, 'IDEMPOTENCY_KEY_REUSED')
    return { ...replay.result }
  }

  const report = inspectionMockStore.find(payload.conditionReportId)
  if (!report || report.orderId !== orderId || report.orderItemId !== orderItemId) {
    throw apiError(404, 'CONDITION_REPORT_NOT_FOUND')
  }
  if (report.stage !== 'RETURN' || !report.insuranceDecision) {
    throw apiError(409, 'INITIAL_INSURANCE_DECISION_REQUIRED')
  }
  if (settledItemIds.has(orderItemId)) throw apiError(409, 'INSURANCE_ALREADY_SETTLED')

  const originalPaymentMethod: PaymentMethod =
    CASH_ORDER_TOTALS[orderId] !== undefined ? 'CASH' : 'ONLINE_MOCK'
  const confirmation = payload.cashReceivedConfirmed

  if (report.insuranceDecision === 'NOT_GOOD') {
    if (confirmation !== undefined) throw apiError(400, 'RETENTION_HAS_NO_REFUND')
  } else if (originalPaymentMethod === 'CASH') {
    if (confirmation !== true) throw apiError(400, 'CASH_REFUND_CONFIRMATION_INVALID')
  } else if (confirmation !== undefined) {
    throw apiError(400, 'CASH_REFUND_CONFIRMATION_INVALID')
  }

  const refunded = report.insuranceDecision === 'GOOD'
  const result: InsuranceSettlement = {
    id: crypto.randomUUID(),
    orderItemId,
    conditionReportId: report.id,
    unitId: report.unitId,
    decision: report.insuranceDecision,
    amount: MOCK_INSURANCE_AMOUNT,
    currency: 'SYP',
    originalPaymentMethod,
    refundMethod: refunded ? originalPaymentMethod : null,
    refundReference: refunded ? `MOCK-REFUND-${orderItemId.slice(0, 8)}` : null,
    settledAt: new Date().toISOString(),
  }

  settledItemIds.add(orderItemId)
  settlementsByKey.set(idempotencyKey, { bodyHash, result })
  return { ...result }
}
