/**
 * Public API of the "tasks" feature.
 *
 * Everything another layer may use is exported here. Deep imports into this
 * feature's internals are blocked by ESLint (see eslint.config.js).
 */

export { preloadTaskPages, taskRoutes } from './routes'

export { useTasks } from './hooks/useTasks'
export { useTask } from './hooks/useTask'
export { useOrderOutboundTasks } from './hooks/useOrderOutboundTasks'
export type { OrderOutboundTasks, OrderPayment } from './hooks/useOrderOutboundTasks'
export { TaskStatusBadge } from './components/TaskStatusBadge'
export { AddressCard } from './components/AddressCard'
export { taskMockStore } from './mock/store'

export { TASK_STATUSES, TASK_TYPES } from './types'
export type {
  DeliveryAddressSnapshot,
  DeliveryTask,
  DeliveryTaskDetail,
  ListTasksParams,
  PaymentMethod,
  PaymentStatus,
  TaskStatus,
  TaskType,
} from './types'
