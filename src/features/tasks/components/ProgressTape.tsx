import type { CSSProperties } from 'react'

/**
 * "How much of my work is done", drawn as a tape measure pulled out to the share of
 * finished jobs.
 *
 * Its own card above the filters, so it reads as a summary and never mixes with the
 * controls. It unrolls once when the numbers change and then stays still.
 *
 * A job is one card (an outbound order or a return). Cancelled jobs are left out of
 * both sides: they were removed, not missed. The marks are in percent (a short tick
 * every 2%, a long one and a number every 10%), so the scale lines up with the value
 * at any width.
 *
 * `scope` names the type filter the numbers were counted under. It follows the tabs,
 * so the heading has to say so: without it the figure jumps on every tab switch and
 * reads as the employee's overall progress having changed.
 */
interface ProgressTapeProps {
  done: number
  total: number
  /** The selected type's label, or undefined when no type filter is applied. */
  scope?: string
}

const MAJOR = [10, 20, 30, 40, 50, 60, 70, 80, 90]

const tick =
  'linear-gradient(to left, color-mix(in srgb, var(--color-secondary) 55%, transparent) 1px, transparent 1px)'

const ticks: CSSProperties = {
  backgroundImage: `${tick}, ${tick}`,
  backgroundSize: '2% 30%, 10% 55%',
  backgroundRepeat: 'repeat-x',
  backgroundPosition: 'right top, right top',
}

export function ProgressTape({ done, total, scope }: ProgressTapeProps) {
  if (total === 0) return null

  const ratio = done / total
  const percent = Math.round(ratio * 100)
  const finished = done === total

  return (
    <section className="animate-card-in rounded-xl border border-border-strong bg-card p-4 shadow-sm">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-secondary">
            {scope ? `نسبة الإنجاز — ${scope}` : 'نسبة الإنجاز'}
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            {finished ? 'أنجزت كل المهام المسندة إليك.' : `${done} من ${total} مهام مكتملة`}
          </p>
        </div>
        <p className={`text-2xl font-bold leading-none ${finished ? 'text-success' : 'text-primary'}`}>
          {percent}%
        </p>
      </div>

      <div
        role="progressbar"
        aria-label="نسبة المهام المكتملة"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="relative mt-3 h-7 rounded-md bg-surface-soft"
      >
        {ratio > 0 ? (
          <div
            // Keyed by the value so the tape unrolls again when it changes.
            key={`${done}/${total}`}
            aria-hidden="true"
            className="absolute inset-0 animate-tape-roll rounded-md border border-primary/40 bg-primary-soft"
            style={{ ...ticks, '--tape-p': ratio } as CSSProperties}
          >
            {MAJOR.map((mark) => (
              <span
                key={mark}
                className="absolute bottom-0.5 translate-x-1/2 text-[9px] font-bold leading-none text-secondary/80"
                style={{ insetInlineStart: `${mark}%` }}
              >
                {mark}
              </span>
            ))}
            {/* The brass hook at the tape's end. */}
            <span
              className="absolute inset-y-0 w-1.5 rounded-sm bg-primary"
              style={{ insetInlineStart: `calc(${ratio * 100}% - 0.375rem)` }}
            />
          </div>
        ) : null}
      </div>
    </section>
  )
}
