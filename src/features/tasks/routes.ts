import { createElement } from 'react'
import type { RouteObject } from 'react-router-dom'

import { paths } from '@/shared/config/paths'
import { lazyPage } from '@/shared/lib/lazyPage'

/**
 * Routes owned by the "tasks" feature.
 *
 * Both are signed-in routes. The guard is NOT applied here: the app layer mounts
 * this array inside its `RequireAuth` layout route, so the protection is declared
 * once for every protected area rather than repeated per feature.
 *
 * Pages are lazy. The page modules are never re-exported from `index.ts` — that
 * would pull them into the main bundle and defeat the splitting.
 */

export const TasksPage = lazyPage(() => import('./pages/TasksPage'), (m) => m.TasksPage)

export const TaskDetailPage = lazyPage(
  () => import('./pages/TaskDetailPage'),
  (m) => m.TaskDetailPage,
)

export const taskRoutes: RouteObject[] = [
  { path: paths.tasks, element: createElement(TasksPage) },
  { path: paths.taskDetail(':taskId'), element: createElement(TaskDetailPage) },
]

/** Warms the chunks a task list leads to. Called by the app layer once it is idle. */
export function preloadTaskPages(): Promise<void> {
  return TaskDetailPage.preload()
}
