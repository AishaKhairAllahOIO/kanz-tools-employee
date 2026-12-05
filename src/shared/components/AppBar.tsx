import type { MouseEvent, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { hasAppHistory } from '@/shared/lib/useGoBack'

import { BackIcon } from './Icons'
import { Logo } from './Logo'

/**
 * The bar at the top of every signed-in screen.
 *
 * Sticky, because the employee scrolls long lists on a phone and both the back
 * affordance and the account control have to stay reachable.
 *
 * The bar spans the full window while the page content below stays in a readable
 * column. That is deliberate: the brand sits in one corner and the account in the
 * other, the way an app header does, instead of both being squeezed into the middle of
 * a wide screen. On a phone the two are the same thing.
 *
 * Two shapes, decided by `backTo`:
 *   top-level screen   the brand mark, a thin divider, then the title
 *   inner screen       a back arrow, then the title — the mark steps aside so the bar
 *                      does not carry a logo AND a back button for the same corner
 *
 * The back arrow points the way back reads in the current direction (right in RTL).
 */
interface AppBarProps {
  title: string
  /**
   * Where to go back to when there is no earlier screen of the app to return to (the
   * page was opened directly). Otherwise the arrow goes back in history, so the previous
   * screen comes back exactly as it was, filters included. Omit on a top-level screen.
   */
  backTo?: string
  /** Rendered at the far end of the bar: the notifications bell and the account. */
  actions?: ReactNode
}

export function AppBar({ title, backTo, actions }: AppBarProps) {
  const navigate = useNavigate()

  const handleBack = (event: MouseEvent<HTMLAnchorElement>) => {
    // Leave modified clicks (new tab, new window) to the browser and the link's href.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (!hasAppHistory()) return
    event.preventDefault()
    void navigate(-1)
  }

  return (
    <header className="sticky top-0 z-10 rounded-b-3xl bg-linear-to-l from-header to-[color-mix(in_srgb,var(--color-header)_78%,black)] shadow-lg shadow-header/25">
      <div className="flex h-16 w-full items-center gap-3 px-4 sm:px-6 lg:px-8">
        {backTo ? (
          <Link
            to={backTo}
            onClick={handleBack}
            aria-label="رجوع"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 active:bg-white/25"
          >
            <BackIcon />
          </Link>
        ) : (
          <>
            <Logo className="h-9 w-auto shrink-0" />
            <span aria-hidden="true" className="h-6 w-px shrink-0 bg-white/25" />
          </>
        )}

        <h1 className="min-w-0 flex-1 truncate text-lg font-bold text-white">{title}</h1>

        {actions}
      </div>
    </header>
  )
}
