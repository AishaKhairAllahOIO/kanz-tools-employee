import { useEffect, useRef } from 'react'

import { TAPE_MAJOR_STEP, tapeTicksVertical } from '@/shared/lib/tapeTicks'

/**
 * A tape measure hanging down the page's end edge, pulled out as the page scrolls.
 *
 * Scroll progress, drawn as the brand's own object (Kanz rents tools). It lives in the
 * side gutter, never over the content, so it only appears from `lg` up — on a phone
 * there is no gutter for it and it would sit on the cards.
 *
 * Purely decorative: `aria-hidden`, no pointer events, and no React state — progress
 * is written to a CSS variable once per animation frame, so scrolling never
 * re-renders. The length eases in slowly so it glides rather than jumps. Re-measured
 * on resize and whenever the page grows (data arriving, "load more").
 */
const LABELS = Array.from({ length: 40 }, (_, i) => i + 1)

export function TapeMeasure() {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      rootRef.current?.style.setProperty('--tape', progress.toFixed(4))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    const observer = new ResizeObserver(schedule)
    observer.observe(document.body)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      observer.disconnect()
    }
  }, [])

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed end-5 top-24 bottom-6 z-[5] hidden w-9 flex-col items-center lg:flex"
    >
      {/* The case. Its reel turns as the tape comes out. */}
      <div className="relative z-10 grid size-9 shrink-0 place-items-center rounded-xl bg-header shadow-md shadow-header/30">
        <div
          className="relative size-5 rounded-full border-2 border-primary bg-white/10 transition-transform duration-700 ease-out"
          style={{ transform: 'rotate(calc(var(--tape, 0) * 900deg))' }}
        >
          <span className="absolute start-0.5 top-1/2 size-1 -translate-y-1/2 rounded-full bg-primary" />
        </div>
      </div>

      <div className="relative -mt-1 w-6 flex-1">
        <div
          className="absolute inset-x-0 top-0 overflow-hidden rounded-b-sm border border-primary/40 bg-primary-soft shadow-sm transition-[height] duration-700 ease-out"
          style={{ height: 'calc(1.5rem + (100% - 1.5rem) * var(--tape, 0))', ...tapeTicksVertical }}
        >
          {LABELS.map((n) => (
            <span
              key={n}
              className="absolute start-0.5 text-[9px] font-bold leading-none text-secondary/80"
              style={{ top: n * TAPE_MAJOR_STEP - 4 }}
            >
              {n}
            </span>
          ))}
          {/* The brass hook on the tape's end. */}
          <span className="absolute inset-x-0 bottom-0 h-1.5 bg-primary" />
        </div>
      </div>
    </div>
  )
}
