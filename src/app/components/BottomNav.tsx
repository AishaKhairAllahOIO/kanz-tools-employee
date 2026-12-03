import { NavLink } from 'react-router-dom'

import { ListIcon, UserIcon } from '@/shared/components/Icons'
import { paths } from '@/shared/config/paths'

/**
 * The two top-level destinations: the work list and the employee's account.
 *
 * Lives in the app layer because it knows about several features' routes. Fixed to the
 * bottom edge, where a thumb reaches it, and padded for the phone's home-indicator
 * safe area.
 */
const ITEMS = [
  { to: paths.tasks, label: 'المهام', Icon: ListIcon },
  { to: paths.profile, label: 'حسابي', Icon: UserIcon },
] as const

export function BottomNav() {
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-xl">
        {ITEMS.map(({ to, label, Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              className={({ isActive }) =>
                [
                  'flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors',
                  isActive ? 'text-primary' : 'text-muted hover:text-secondary',
                ].join(' ')
              }
            >
              <Icon className="size-5" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
