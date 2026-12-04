import { useEffect, useRef, useState } from 'react'

import type { ConditionInspection } from '@/features/inspections'
import { getErrorCode } from '@/shared/api/errors'
import { Button } from '@/shared/components/Button'

import { useSettleInsurance } from '../hooks/useWorkflow'

import { InlineError } from './InlineError'

/**
 * Settles the insurance deposit by itself, right after the unit is collected.
 *
 * Nothing is shown on success: the RETURN inspection already carries the decision, and
 * the pickup confirmation told the employee that a "good" decision returns the deposit
 * (in cash, from them, when the order was paid in cash). So confirming the pickup is the
 * confirmation, and there is no separate step to press.
 *
 * Cash is learned the way the server teaches it: the first attempt omits
 * `cashReceivedConfirmed`; if the server answers CASH_REFUND_CONFIRMATION_INVALID the
 * refund is a cash one and the attempt repeats with the flag. A retained deposit
 * (NOT_GOOD) never carries it. Keys are derived (see `lib/idempotency.ts`), so a repeat
 * replays the stored result instead of paying twice.
 *
 * Renders only when something went wrong, so a failed settlement is never silent.
 */
interface AutoSettlementProps {
  orderId: string
  report: ConditionInspection
  onDone: () => void
}

export function AutoSettlement({ orderId, report, onDone }: AutoSettlementProps) {
  const settle = useSettleInsurance()
  const [failure, setFailure] = useState<unknown>(null)
  const started = useRef(false)

  const run = async () => {
    setFailure(null)
    const target = { orderId, orderItemId: report.orderItemId }
    try {
      try {
        await settle.mutateAsync({ ...target, payload: { conditionReportId: report.id } })
      } catch (error) {
        if (getErrorCode(error) !== 'CASH_REFUND_CONFIRMATION_INVALID') throw error
        await settle.mutateAsync({
          ...target,
          payload: { conditionReportId: report.id, cashReceivedConfirmed: true },
        })
      }
      onDone()
    } catch (error) {
      if (getErrorCode(error) === 'INSURANCE_ALREADY_SETTLED') onDone()
      else setFailure(error)
    }
  }

  useEffect(() => {
    if (started.current) return
    started.current = true
    void run()
    // Runs once per mount; `run` is recreated every render and must not retrigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!failure) return null

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-error/30 bg-error/5 p-4">
      <p className="text-sm font-semibold text-error">تعذّرت تسوية مبلغ التأمين تلقائيًا</p>
      <InlineError error={failure} />
      <Button onClick={() => void run()} disabled={settle.isPending}>
        {settle.isPending ? 'جارٍ المحاولة…' : 'إعادة المحاولة'}
      </Button>
    </div>
  )
}
