import { useCallback, useState } from 'react'

import { useLogout } from '@/features/auth'
import { Avatar } from '@/shared/components/Avatar'
import { useDismissable } from '@/shared/lib/useDismissable'

import { useAccount } from '../hooks/useAccount'

/**
 * The account control in the app bar: who is signed in, and the way out.
 *
 * Sits in the `account` feature rather than in `shared/components/AppBar`, because
 * the bar must stay product-agnostic — `shared` may not import a feature. Pages
 * pass this in through the bar's `actions` slot instead.
 *
 * A popover rather than a bare sign-out button: a mis-tap on a sign-out button in
 * the corner of every screen is easy and annoying to recover from, so the action
 * sits one deliberate tap deeper, behind the identity it belongs to.
 *
 * The name and phone come from `GET /account/me`. No internal id is shown.
 */
export function AccountMenu() {
  const [isOpen, setIsOpen] = useState(false)
  const close = useCallback(() => setIsOpen(false), [])
  const containerRef = useDismissable<HTMLDivElement>(isOpen, close)

  const account = useAccount()
  const logout = useLogout()

  const fullName = account.data?.fullName
  const phone = account.data?.phone

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="الحساب"
        className="relative flex size-11 items-center justify-center rounded-full transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <Avatar className="size-9 ring-2 ring-white/70" />
        {/* Signed-in indicator: the menu only exists for an active session. */}
        <span
          aria-hidden="true"
          className="absolute bottom-1 end-1 size-2.5 rounded-full bg-success ring-2 ring-header"
        />
      </button>

      {isOpen ? (
        <div
          role="menu"
          className="absolute end-0 top-full z-20 mt-2 w-60 overflow-hidden rounded-xl border border-border bg-white shadow-lg"
        >
          <div className="flex items-center gap-3 border-b border-border p-3">
            <Avatar className="size-11" />

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-secondary">
                {account.isPending ? '…' : (fullName ?? 'موظف')}
              </p>

              {phone ? (
                <p className="mt-0.5 truncate text-xs text-muted" dir="ltr">
                  {phone}
                </p>
              ) : null}
            </div>
          </div>

          {account.isError ? (
            <div className="border-b border-border px-3 py-2">
              <p className="text-xs text-error">تعذّر تحميل بيانات الحساب.</p>
            </div>
          ) : null}

          <button
            type="button"
            role="menuitem"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="flex min-h-11 w-full items-center gap-2 px-3 text-start text-sm font-medium text-error transition-colors hover:bg-error/5 disabled:cursor-not-allowed disabled:text-error/50"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4 rtl:-scale-x-100"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
            </svg>
            {logout.isPending ? 'جارٍ تسجيل الخروج…' : 'تسجيل الخروج'}
          </button>
        </div>
      ) : null}
    </div>
  )
}
