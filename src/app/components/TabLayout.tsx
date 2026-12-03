import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

import { LoadingScreen } from '@/shared/components/LoadingScreen'
import { paths } from '@/shared/config/paths'

import { BottomNav } from './BottomNav'

/**
 * Wraps the signed-in screens and shows the bottom navigation on the two top-level
 * ones only. Detail and workflow screens keep the whole viewport: a task form with
 * its own primary button should not sit above a second row of buttons.
 *
 * Has its own Suspense boundary so the bar stays on screen while a tab's page chunk
 * loads, instead of vanishing with the root fallback.
 */
const TAB_PATHS: readonly string[] = [paths.tasks, paths.profile]

export function TabLayout() {
  const { pathname } = useLocation()
  const showNav = TAB_PATHS.includes(pathname)

  return (
    <>
      <div className={showNav ? 'pb-[calc(3.5rem+env(safe-area-inset-bottom))]' : undefined}>
        <Suspense fallback={<LoadingScreen />}>
          <Outlet />
        </Suspense>
      </div>
      {showNav ? <BottomNav /> : null}
    </>
  )
}
