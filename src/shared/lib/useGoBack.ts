import { useNavigate } from 'react-router-dom'

/**
 * "Back" that goes where the employee actually came from.
 *
 * A fixed parent route throws away the screen's state: back from a return card to
 * `/tasks` would drop the `?type=RETURN_PICKUP` filter the list was opened with. Going
 * back in history returns to the exact URL, so the filters (kept in the query string)
 * and the scroll position (see `ScrollRestoration` in RootLayout) come back with it.
 *
 * History is used only when the app itself has an earlier entry. A screen opened
 * directly (a notification, a bookmark, a reload) has nothing of ours behind it, and
 * `-1` would leave the app, so those go to the fallback instead.
 */

/** react-router keeps the position in the session history in `history.state.idx`. */
export function hasAppHistory(): boolean {
  const state: unknown = window.history.state
  const idx = typeof state === 'object' && state !== null ? (state as { idx?: unknown }).idx : 0
  return typeof idx === 'number' && idx > 0
}

export function useGoBack(fallback: string): () => void {
  const navigate = useNavigate()

  return () => {
    if (hasAppHistory()) void navigate(-1)
    else void navigate(fallback, { replace: true })
  }
}
