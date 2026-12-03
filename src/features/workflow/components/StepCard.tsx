import type { ReactNode } from 'react'

/**
 * One stage of a workflow screen: a numbered heading, a one-line state, and the
 * controls for it. `state` drives the visual weight — the stage the employee is on
 * is emphasised, finished ones recede, and later ones are shown dimmed so the whole
 * journey stays visible without inviting a tap on something not yet allowed.
 */
export type StepState = 'upcoming' | 'current' | 'done'

interface StepCardProps {
  number: number
  title: string
  state: StepState
  summary?: string
  children?: ReactNode
}

const CARD: Record<StepState, string> = {
  upcoming: 'border-border bg-white opacity-60',
  current: 'border-primary/50 bg-white',
  done: 'border-success/30 bg-white',
}

const BADGE: Record<StepState, string> = {
  upcoming: 'bg-surface text-muted',
  current: 'bg-primary text-white',
  done: 'bg-success text-white',
}

export function StepCard({ number, title, state, summary, children }: StepCardProps) {
  return (
    <section className={`rounded-xl border p-4 ${CARD[state]}`}>
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${BADGE[state]}`}
        >
          {state === 'done' ? '✓' : number}
        </span>
        <div className="min-w-0">
          <h2 className="font-semibold text-secondary">{title}</h2>
          {summary ? <p className="mt-0.5 text-sm text-muted">{summary}</p> : null}
        </div>
      </header>

      {children ? <div className="mt-3 flex flex-col gap-3">{children}</div> : null}
    </section>
  )
}
