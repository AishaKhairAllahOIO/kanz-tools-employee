import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'

import { queryKeys } from '@/shared/api/queryKeys'

import {
  enablePush,
  getPermission,
  getPushSupport,
  listenForegroundMessages,
  refreshPushRegistration,
} from '../lib/push'
import type { PushSupport } from '../lib/push'

export interface PushState {
  support: PushSupport
  permission: NotificationPermission
  isEnabling: boolean
  /** True when enabling failed for a reason other than the employee saying no. */
  failed: boolean
  enable: () => void
}

/**
 * Push state for the bell panel.
 *
 * Mounted once with the bell (i.e. whenever an employee is signed in). If push was
 * already allowed it silently re-registers the token and listens for messages while the
 * app is open; otherwise it exposes `enable` for the "turn on alerts" button.
 */
export function usePush(): PushState {
  const queryClient = useQueryClient()
  const support = getPushSupport()
  const [permission, setPermission] = useState<NotificationPermission>(getPermission)
  const [isEnabling, setIsEnabling] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (support !== 'ready' || permission !== 'granted') return

    let unsubscribe: (() => void) | undefined
    let cancelled = false

    void refreshPushRegistration().catch(() => undefined)
    void listenForegroundMessages(() => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
    })
      .then((stop) => {
        if (cancelled) stop()
        else unsubscribe = stop
      })
      .catch(() => undefined)

    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [support, permission, queryClient])

  const enable = useCallback(() => {
    setIsEnabling(true)
    setFailed(false)
    enablePush()
      .then(setPermission)
      .catch(() => setFailed(true))
      .finally(() => setIsEnabling(false))
  }, [])

  return { support, permission, isEnabling, failed, enable }
}
