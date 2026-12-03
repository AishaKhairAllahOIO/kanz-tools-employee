import { useEffect, useState } from 'react'

import { useSessionStore } from '@/shared/stores/sessionStore'

import { AuthPageLayout } from '../components/AuthPageLayout'
import { LoginForm } from '../components/LoginForm'

/**
 * Login page.
 *
 * Also the single place the "session expired" notice is shown.
 *
 * Reading and clearing are deliberately split:
 *
 *  - The READ is a lazy `useState` initialiser, so the value is captured on the first
 *    render and the banner cannot disappear underneath the user. StrictMode
 *    double-invokes initialisers in development, so this one stays pure — it only
 *    reads.
 *  - The CLEAR is an effect. Clearing inside the initialiser would be an impure
 *    initialiser: StrictMode's second invocation would read `false` and the banner
 *    would never show in development. Running the effect twice is harmless, because
 *    the value is already captured in state and clearing is idempotent.
 */
export function LoginPage() {
  const [sessionExpired] = useState(() => useSessionStore.getState().sessionExpired)

  useEffect(() => {
    // Consume it so a later visit to /login does not repeat the notice.
    useSessionStore.getState().consumeSessionExpired()
  }, [])

  return (
    <AuthPageLayout title="أهلاً بعودتك ! سجّل دخولك">
      {sessionExpired ? (
        <div
          role="status"
          className="mb-4 rounded-lg border border-primary/30 bg-primary-soft p-3 text-start text-sm text-secondary"
        >
          انتهت صلاحية الجلسة. سجّل الدخول من جديد للمتابعة.
        </div>
      ) : null}

      <LoginForm />
    </AuthPageLayout>
  )
}
