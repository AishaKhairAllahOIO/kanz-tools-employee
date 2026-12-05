import { AxiosError, AxiosHeaders } from 'axios'

import type { CursorPage } from '@/shared/types/api'

import type { DeliveryTask, DeliveryTaskDetail, ListTasksParams } from '../types'

import { MOCK_TASKS } from './data'
import { taskMockStore } from './store'

/**
 * Delivery-task endpoints, served from memory.
 *
 * Same function names, same signatures, same return types as `tasksApi.ts`.
 *
 * The pagination is real, not faked: the cursor is an opaque base64url blob built
 * from the last row's `createdAt` and `id`, exactly as `encodeCursor` does on the
 * server, and an unreadable one produces the same 400 INVALID_CURSOR. That means
 * infinite scroll is genuinely exercised in a mock build rather than silently
 * returning everything at once.
 */

const DEFAULT_PAGE_SIZE = 25
const MAX_PAGE_SIZE = 100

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

/* ------------------------------------------------------------------- cursor */

interface CursorPosition {
  createdAt: string
  id: string
}

function encodeCursor(position: CursorPosition): string {
  const json = JSON.stringify(position)
  return btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decodeCursor(cursor: string): CursorPosition {
  try {
    const base64 = cursor.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const parsed: unknown = JSON.parse(atob(padded))

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof (parsed as CursorPosition).createdAt !== 'string' ||
      typeof (parsed as CursorPosition).id !== 'string'
    ) {
      throw new Error('bad shape')
    }

    return parsed as CursorPosition
  } catch {
    throw apiError(400, 'INVALID_CURSOR', 'The pagination cursor is invalid.')
  }
}

/** The server's keyset comparison: `(created_at, id) < (cursorCreatedAt, cursorId)`. */
function isBefore(task: DeliveryTask, position: CursorPosition): boolean {
  if (task.createdAt !== position.createdAt) return task.createdAt < position.createdAt
  return task.id < position.id
}

/* ---------------------------------------------------------------- endpoints */

function stripDetail(task: DeliveryTaskDetail): DeliveryTask {
  // The list endpoint's SELECT has no address column, so neither does the mock's.
  // Named rather than destructured-and-discarded, because the lint rule that bans
  // unused bindings is worth keeping strict.
  return {
    id: task.id,
    orderId: task.orderId,
    orderItemId: task.orderItemId,
    unitId: task.unitId,
    taskType: task.taskType,
    status: task.status,
    assignedEmployeeId: task.assignedEmployeeId,
    assignedBy: task.assignedBy,
    assignedAt: task.assignedAt,
    scheduledAt: task.scheduledAt,
    startedAt: task.startedAt,
    completedAt: task.completedAt,
    createdAt: task.createdAt,
    amountDue: task.amountDue,
    paymentMethod: task.paymentMethod,
    paymentStatus: task.paymentStatus,
    orderNumber: task.orderNumber,
    unitTitle: task.unitTitle,
  }
}

export async function listTasks(params: ListTasksParams = {}): Promise<CursorPage<DeliveryTask>> {
  await delay()

  const pageSize = Math.min(Math.max(params.pageSize ?? DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE)

  // Newest first, matching `ORDER BY t.created_at DESC, t.id DESC`.
  let rows = [...MOCK_TASKS].sort((left, right) =>
    left.createdAt === right.createdAt
      ? right.id.localeCompare(left.id)
      : right.createdAt.localeCompare(left.createdAt),
  )

  if (params.taskType) rows = rows.filter((task) => task.taskType === params.taskType)
  if (params.status) rows = rows.filter((task) => task.status === params.status)

  if (params.cursor) {
    const position = decodeCursor(params.cursor)
    rows = rows.filter((task) => isBefore(task, position))
  }

  // Over-fetch by one to learn whether another page exists, as `cursorPage` does.
  const window = rows.slice(0, pageSize + 1)
  const hasMore = window.length > pageSize
  const items = hasMore ? window.slice(0, pageSize) : window
  const last = items.at(-1)

  return {
    items: items.map(stripDetail),
    nextCursor:
      hasMore && last ? encodeCursor({ createdAt: last.createdAt, id: last.id }) : null,
  }
}

export async function getTask(taskId: string): Promise<DeliveryTaskDetail> {
  await delay()

  const task = taskMockStore.get(taskId)

  // The real query filters by assignee, so "not found" and "not yours" are the same.
  if (!task) throw apiError(404, 'NOT_FOUND', 'DELIVERY_TASK_NOT_FOUND')

  return task
}
