import { useCallback, useState } from 'react'

import { useDismissable } from '@/shared/lib/useDismissable'

/**
 * The bell in the app bar.
 *
 * The backend has no notifications endpoint at all — nothing lists, counts or marks
 * them read — so there is genuinely nothing to show yet. The control exists so the bar
 * has its final shape and the feature has a place to land; it opens an honest empty
 * panel and carries NO unread badge, because a badge with an invented number would be
 * worse than none.
 *
 * TODO(backend): wire the list and the unread count when an endpoint exists.
 */
export function NotificationsButton() {
  const [isOpen, setIsOpen] = useState(false)
  const close = useCallback(() => setIsOpen(false), [])
  const containerRef = useDismissable<HTMLDivElement>(isOpen, close)

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label="الإشعارات"
        className="flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5"
        >
          <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" />
          <path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
      </button>

      {isOpen ? (
        <div
          role="dialog"
          aria-label="الإشعارات"
          className="absolute end-0 top-full z-20 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-white p-4 text-center shadow-lg"
        >
          <p className="text-sm font-semibold text-secondary">لا توجد إشعارات</p>
          <p className="mt-1 text-xs text-muted">ستظهر هنا تنبيهات مهامك عند توفرها.</p>
        </div>
      ) : null}
    </div>
  )
}
