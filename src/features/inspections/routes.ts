import { createElement } from 'react'
import type { RouteObject } from 'react-router-dom'

import { paths } from '@/shared/config/paths'
import { lazyPage } from '@/shared/lib/lazyPage'

/**
 * Routes owned by the "inspections" feature.
 *
 * Both are signed-in routes. The guard is applied once by the app layer's
 * `RequireAuth` layout route, not repeated here.
 */

export const InspectionFormPage = lazyPage(
  () => import('./pages/InspectionFormPage'),
  (m) => m.InspectionFormPage,
)

export const InspectionDetailPage = lazyPage(
  () => import('./pages/InspectionDetailPage'),
  (m) => m.InspectionDetailPage,
)

export const inspectionRoutes: RouteObject[] = [
  {
    path: paths.itemInspection(':orderId', ':itemId'),
    element: createElement(InspectionFormPage),
  },
  {
    path: paths.inspectionDetail(':inspectionId'),
    element: createElement(InspectionDetailPage),
  },
]

/** Warms the inspection screens the workflow steps lead to. Called once the app is idle. */
export function preloadInspectionPages(): Promise<unknown> {
  return Promise.all([InspectionFormPage.preload(), InspectionDetailPage.preload()])
}
