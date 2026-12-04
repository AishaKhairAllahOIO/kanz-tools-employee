import type { CSSProperties } from 'react'

import { tapeTicks } from '@/shared/lib/tapeTicks'

/**
 * A strip of tape measure along the bottom edge of a card, unrolling once when the
 * card appears and stopping at `progress` (0..1): a finished job is a tape fully out,
 * a job under way is a tape part-way out, ending at its brass hook.
 *
 * Decorative only; the status badge is what carries the meaning. The parent must be
 * `relative` (and `overflow-hidden`, to keep the strip inside the rounded corners).
 */
export function TapeStrip({ progress }: { progress: number }) {
  if (progress <= 0) return null
  const p = Math.min(1, progress)

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-2 animate-tape-roll border-t border-primary/30 bg-primary-soft"
      style={{ ...tapeTicks, '--tape-p': p } as CSSProperties}
    >
      {p < 1 ? (
        <span
          className="absolute inset-y-0 w-1.5 bg-primary"
          style={{ insetInlineStart: `calc(${p * 100}% - 0.375rem)` }}
        />
      ) : null}
    </span>
  )
}
