import { createElement } from 'react'
import type { RouteObject } from 'react-router-dom'

import { paths } from '@/shared/config/paths'
import { lazyPage } from '@/shared/lib/lazyPage'

/**
 * Routes owned by the "visits" feature. Mounted inside the app's `RequireAuth` layout
 * route; the page is lazy and never re-exported from `index.ts`.
 */

export const VisitPage = lazyPage(() => import('./pages/VisitPage'), (m) => m.VisitPage)

export const visitRoutes: RouteObject[] = [
  { path: paths.visit(':orderId'), element: createElement(VisitPage) },
]

/** Warms the visit chunk. Called by the app layer once it is idle. */
export function preloadVisitPage(): Promise<void> {
  return VisitPage.preload()
}
