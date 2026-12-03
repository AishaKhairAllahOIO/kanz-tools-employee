import type { DeliveryTask, DeliveryTaskDetail, TaskType } from '../types'

import { MOCK_TASKS } from './data'

/**
 * The mock's in-memory task table, with the few operations other mocks need.
 *
 * `dispatch`, `handover`, `return-pickup` and `company-arrival` all change task rows
 * on the real backend, so the workflow mock has to change the same rows this feature
 * serves — otherwise a mock-mode dispatch would succeed and the list would still show
 * the old status.
 *
 * Every read returns a COPY and `patch` replaces the stored object instead of editing
 * it. That matters beyond tidiness: React Query decides whether a refetch changed
 * anything by deep-comparing with the cached value, and a mutated-in-place object
 * would compare equal to itself and never re-render.
 */
export const taskMockStore = {
  get(taskId: string): DeliveryTaskDetail | undefined {
    const found = MOCK_TASKS.find((task) => task.id === taskId)
    return found ? { ...found } : undefined
  },

  byOrder(orderId: string, taskType: TaskType): DeliveryTaskDetail[] {
    return MOCK_TASKS.filter((task) => task.orderId === orderId && task.taskType === taskType).map(
      (task) => ({ ...task }),
    )
  },

  patch(taskId: string, changes: Partial<DeliveryTask>): void {
    const index = MOCK_TASKS.findIndex((task) => task.id === taskId)
    if (index === -1) return
    MOCK_TASKS[index] = { ...MOCK_TASKS[index], ...changes }
  },
}
