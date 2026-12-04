import type { CSSProperties } from 'react'

/**
 * The tick marks of a tape measure, as two repeating backgrounds: a short tick every
 * 6px and a long one every 30px. Drawn from the start edge (right, in RTL), so the
 * marks line up with the numbers the tape measure places every 30px.
 */
export const TAPE_MAJOR_STEP = 30

const tick = 'linear-gradient(to left, color-mix(in srgb, var(--color-secondary) 70%, transparent) 1px, transparent 1px)'

export const tapeTicks: CSSProperties = {
  backgroundImage: `${tick}, ${tick}`,
  backgroundSize: `6px 28%, ${TAPE_MAJOR_STEP}px 55%`,
  backgroundRepeat: 'repeat-x',
  backgroundPosition: 'right top, right top',
}

