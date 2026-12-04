import { NotificationsButton } from '@/features/notifications'

import { AccountMenu } from './AccountMenu'

/**
 * What sits at the far end of the app bar: the bell, then the account.
 *
 * In RTL the far end is the LEFT, and the account is the outermost control — the
 * corner a thumb or cursor reaches last and mis-taps least. Pages pass this as the
 * bar's `actions`, so the pair is defined once.
 */
export function HeaderActions() {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <NotificationsButton />
      <AccountMenu />
    </div>
  )
}
