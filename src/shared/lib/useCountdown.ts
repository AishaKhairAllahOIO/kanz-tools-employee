import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * A one-second countdown in whole seconds — EMP-1.
 *
 * Used for the OTP resend cooldown, whose length always comes from the API
 * (`resendAvailableIn`, or `Retry-After` on a 429). Never hard-code the duration.
 *
 * Deadline-based rather than decrement-based: the remaining time is derived from a
 * target timestamp on every tick. A decrementing counter drifts, and silently stalls
 * when a mobile browser throttles timers in a backgrounded tab — which is exactly
 * when a field user switches away to read the SMS.
 *
 * It starts at zero and is armed by calling `start(seconds)`, never by an argument:
 * reading the clock during render is impure, so the deadline is only ever set from
 * an event handler or an effect.
 */
export function useCountdown() {
  const [secondsLeft, setSecondsLeft] = useState(0)
  const deadlineRef = useRef(0)

  const start = useCallback((seconds: number) => {
    const whole = Math.max(0, Math.floor(seconds))
    deadlineRef.current = whole > 0 ? Date.now() + whole * 1000 : 0
    setSecondsLeft(whole)
  }, [])

  useEffect(() => {
    if (secondsLeft <= 0) return

    // Twice a second, so the displayed value never lags by a visible beat.
    const intervalId = setInterval(() => {
      const remainingMs = deadlineRef.current - Date.now()
      setSecondsLeft(remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0)
    }, 500)

    return () => clearInterval(intervalId)
  }, [secondsLeft])

  return { secondsLeft, isRunning: secondsLeft > 0, start }
}
