import { useCallback, useState } from 'react'
import { NavLink } from 'react-router-dom'

import { useLogout } from '@/features/auth'
import { Avatar } from '@/shared/components/Avatar'
import { ListIcon, UserIcon } from '@/shared/components/Icons'
import { paths } from '@/shared/config/paths'
import { useDismissable } from '@/shared/lib/useDismissable'

import { useAccount } from '../hooks/useAccount'

/**
 * The two top-level destinations. The list is the landing screen, so it comes first;
 * the account screen is reached from here instead of from a bottom tab bar.
 */
const NAV_ITEMS = [
  { to: paths.tasks, label: 'المهام', Icon: ListIcon },
  { to: paths.profile, label: 'حسابي', Icon: UserIcon },
] as const

/**
 * The account control in the app bar: who is signed in, where to go, and the way out.
 *
 * Sits in the `account` feature rather than in `shared/components/AppBar`, because
 * the bar must stay product-agnostic — `shared` may not import a feature. Pages
 * pass this in through the bar's `actions` slot instead.
 *
 * One menu for navigation and sign-out, so the bar carries a single control instead of
 * a tab bar plus an account button. Sign-out is the last item, separated from the
 * destinations, because a mis-tap on it is annoying to recover from.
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
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`absolute -bottom-0.5 start-0 size-4 rounded-full bg-header p-0.5 text-white transition-transform ${isOpen ? 'rotate-180' : ''}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
        {/* Signed-in indicator: the menu only exists for an active session. */}
        <span
          aria-hidden="true"
          className="absolute end-0.5 top-1 size-2.5 rounded-full bg-success ring-2 ring-header"
        />
      </button>

      {isOpen ? (
        <div
          role="menu"
          className="absolute end-0 top-full z-20 mt-2 w-60 overflow-hidden rounded-xl border border-border bg-card shadow-lg"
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

          <nav aria-label="التنقل الرئيسي" className="p-1.5">
            {NAV_ITEMS.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                role="menuitem"
                onClick={close}
                className={({ isActive }) =>
                  [
                    'flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary-soft text-secondary'
                      : 'text-secondary/80 hover:bg-surface hover:text-secondary',
                  ].join(' ')
                }
              >
                <Icon className="size-[1.125rem]" />
                {label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            role="menuitem"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="flex min-h-11 w-full items-center gap-2.5 border-t border-border px-4 text-start text-sm font-medium text-error transition-colors hover:bg-error/5 disabled:cursor-not-allowed disabled:text-error/50"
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
