import { useEffect, useState } from 'react'

import { TAPE_MAJOR_STEP, tapeTicks } from '@/shared/lib/tapeTicks'

/**
 * The moment an order is handed over: a tape measure unrolls all the way out, a check
 * mark pops at its end, and the overlay clears itself.
 *
 * It plays only when the order turns delivered WHILE this screen is open. The status
 * at mount is remembered, so reopening an order that was delivered yesterday shows the
 * finished steps quietly instead of celebrating again.
 *
 * The text is announced (`role="status"`); the tape itself is decoration. A tap
 * anywhere, the button, or Escape closes it early.
 */
const SHOW_FOR_MS = 3600
const LABELS = Array.from({ length: 10 }, (_, i) => i + 1)

export function DeliveredCelebration({ delivered }: { delivered: boolean }) {
  const [wasDeliveredAtMount] = useState(delivered)
  const [dismissed, setDismissed] = useState(false)
  const visible = delivered && !wasDeliveredAtMount && !dismissed

  useEffect(() => {
    if (!visible) return
    const timer = window.setTimeout(() => setDismissed(true), SHOW_FOR_MS)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDismissed(true)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [visible])

  if (!visible) return null

  return (
    <div
      className="fixed inset-0 z-50 grid animate-fade-in place-items-center bg-header/40 p-6 backdrop-blur-sm"
      onClick={() => setDismissed(true)}
    >
      <div
        role="status"
        className="w-full max-w-xs animate-card-in rounded-3xl bg-white p-6 text-center shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Case + tape, unrolling from the case to the check mark. */}
        <div aria-hidden="true" className="flex items-center">
          <div className="relative z-10 grid size-10 shrink-0 place-items-center rounded-xl bg-header shadow-md">
            <span className="size-5 rounded-full border-2 border-primary" />
          </div>
          <div className="relative -ms-1 h-7 flex-1 overflow-hidden">
            <div
              className="absolute inset-0 animate-tape-roll rounded-e-sm border border-primary/40 bg-primary-soft [animation-delay:150ms]"
              style={tapeTicks}
            >
              {LABELS.map((n) => (
                <span
                  key={n}
                  className="absolute bottom-0 text-[9px] font-bold leading-3 text-secondary/80"
                  style={{ insetInlineStart: n * TAPE_MAJOR_STEP + 2 }}
                >
                  {n}
                </span>
              ))}
            </div>
          </div>
          <span className="-ms-2 grid size-9 shrink-0 animate-pop place-items-center rounded-full bg-success text-lg font-bold text-white shadow-md shadow-success/30 [animation-delay:1000ms]">
            ✓
          </span>
        </div>

        <p className="mt-5 text-lg font-bold text-secondary">تم تسليم الطلب</p>
        <p className="mt-1 text-sm text-muted">أحسنت! أُغلقت المهمة بنجاح.</p>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="mt-5 h-10 rounded-xl bg-primary px-6 text-sm font-semibold text-white shadow-sm shadow-primary/30 transition-colors hover:bg-primary/90"
        >
          متابعة
        </button>
      </div>
    </div>
  )
}
