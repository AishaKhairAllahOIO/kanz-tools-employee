import { createElement } from 'react'
import type { RouteObject } from 'react-router-dom'

import { paths } from '@/shared/config/paths'
import { lazyPage } from '@/shared/lib/lazyPage'

/**
 * Routes owned by the "profile" feature — the employee's own account screen.
 *
 * A signed-in route: the app layer mounts this array inside its `RequireAuth` layout
 * route. The page is lazy and never re-exported from `index.ts`, so it stays out of
 * the main bundle.
 */
export const ProfilePage = lazyPage(() => import('./pages/ProfilePage'), (m) => m.ProfilePage)

export const profileRoutes: RouteObject[] = [{ path: paths.profile, element: createElement(ProfilePage) }]

/** Warms the profile chunk for the account menu. Called by the app layer once it is idle. */
export function preloadProfilePage(): Promise<void> {
  return ProfilePage.preload()
}
