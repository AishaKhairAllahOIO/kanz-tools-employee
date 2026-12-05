import { preloadInspectionPages } from '@/features/inspections'
import { preloadProfilePage } from '@/features/profile'
import { preloadTaskPages } from '@/features/tasks'
import { preloadVisitPage } from '@/features/visits'
import { preloadWorkflowPages } from '@/features/workflow'

/**
 * Downloads the signed-in screens' code while the browser is idle.
 *
 * Every screen is its own lazy chunk, which keeps the first load small but means the
 * first tap on a card waits for a chunk before the screen's own data request can even
 * start. On mobile data that is a full extra round trip on the most common action.
 * The chunks are a few kilobytes each, so they are fetched once the list has painted.
 *
 * Skipped entirely when the device asks to save data. Failures are ignored: the screen
 * simply loads on demand, exactly as it would have without this.
 *
 * Returns a cancel function for the effect cleanup.
 */
interface NetworkInformation {
  saveData?: boolean
}

export function preloadSignedInPages(): () => void {
  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection
  if (connection?.saveData) return () => undefined

  const run = () => {
    void Promise.allSettled([
      preloadTaskPages(),
      preloadWorkflowPages(),
      preloadInspectionPages(),
      preloadProfilePage(),
      preloadVisitPage(),
    ])
  }

  // Safari has no requestIdleCallback; the typings pretend every browser does.
  if (typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(run, { timeout: 4000 })
    return () => window.cancelIdleCallback(handle)
  }

  const handle = window.setTimeout(run, 2000)
  return () => window.clearTimeout(handle)
}
