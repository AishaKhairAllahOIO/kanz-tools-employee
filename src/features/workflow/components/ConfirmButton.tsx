import { useState } from 'react'

import { Button } from '@/shared/components/Button'

/**
 * A two-press button for commands that cannot be undone.
 *
 * The first press only reveals the warning and a second button; nothing is sent until
 * that one is pressed. Cheaper than a modal, and it keeps the warning next to the
 * thing it is about.
 */
interface ConfirmButtonProps {
  label: string
  confirmLabel: string
  warning: string
  onConfirm: () => void
  isPending: boolean
  disabled?: boolean
  variant?: 'primary' | 'danger'
}

export function ConfirmButton({
  label,
  confirmLabel,
  warning,
  onConfirm,
  isPending,
  disabled = false,
  variant = 'primary',
}: ConfirmButtonProps) {
  const [isConfirming, setIsConfirming] = useState(false)

  if (!isConfirming) {
    return (
      <Button variant={variant} disabled={disabled} onClick={() => setIsConfirming(true)}>
        {label}
      </Button>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <p role="status" className="rounded-lg border border-primary/40 bg-primary-soft p-3 text-sm text-secondary">
        {warning}
      </p>
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <Button variant={variant} disabled={isPending || disabled} onClick={onConfirm}>
          {isPending ? 'جارٍ التنفيذ…' : confirmLabel}
        </Button>
        <Button variant="secondary" disabled={isPending} onClick={() => setIsConfirming(false)}>
          رجوع
        </Button>
      </div>
    </div>
  )
}
