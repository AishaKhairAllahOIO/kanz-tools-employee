import { createElement } from 'react'
import type { RouteObject } from 'react-router-dom'

import { paths } from '@/shared/config/paths'
import { lazyPage } from '@/shared/lib/lazyPage'

/**
 * Routes owned by the "workflow" feature. Mounted inside the app's `RequireAuth`
 * layout route; pages are lazy and never re-exported from `index.ts`.
 */

export const OrderDeliveryPage = lazyPage(
  () => import('./pages/OrderDeliveryPage'),
  (m) => m.OrderDeliveryPage,
)

export const ReturnTaskPage = lazyPage(
  () => import('./pages/ReturnTaskPage'),
  (m) => m.ReturnTaskPage,
)

export const workflowRoutes: RouteObject[] = [
  { path: paths.orderDelivery(':orderId'), element: createElement(OrderDeliveryPage) },
  { path: paths.returnFlow(':taskId'), element: createElement(ReturnTaskPage) },
]

/** Warms the chunks a task card leads to. Called by the app layer once it is idle. */
export function preloadWorkflowPages(): Promise<unknown> {
  return Promise.all([OrderDeliveryPage.preload(), ReturnTaskPage.preload()])
}
