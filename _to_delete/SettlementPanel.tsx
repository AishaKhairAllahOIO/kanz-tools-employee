import { useState } from 'react'

import { INSURANCE_DECISION_LABELS } from '@/features/inspections'
import type { ConditionInspection } from '@/features/inspections'
import { getErrorCode } from '@/shared/api/errors'
import { Button } from '@/shared/components/Button'

import { useSettleInsurance, useSettlement } from '../hooks/useWorkflow'

import { InlineError } from './InlineError'

/**
 * Settle the insurance deposit using the RETURN inspection's decision.
 *
 * The employee cannot read how the order was paid, and the cash-confirmation rule
 * depends on it, so the first attempt omits `cashReceivedConfirmed`. If the server
 * answers CASH_REFUND_CONFIRMATION_INVALID the refund is a cash one and the
 * confirmation checkbox appears; the retry then sends `true`.
 *
 * A retained deposit (NOT_GOOD) must never carry the flag, so that path never offers it.
 */
interface SettlementPanelProps {
  orderId: string
  report: ConditionInspection
}

const METHOD_LABELS = { CASH: 'نقدًا', ONLINE_MOCK: 'إلكترونيًا' } as const

export function SettlementPanel({ orderId, report }: SettlementPanelProps) {
  const settled = useSettlement(report.orderItemId)
  const settle = useSettleInsurance()
  const [needsCash, setNeedsCash] = useState(false)
  const [confirmed, setConfirmed] = useState(false)

  const retained = report.insuranceDecision === 'NOT_GOOD'

  if (settled) {
    return (
      <div role="status" className="rounded-lg border border-success/30 bg-success/5 p-3 text-sm">
        <p className="font-semibold text-success">تمت التسوية</p>
        <p className="mt-1 text-secondary">
          {settled.decision === 'NOT_GOOD'
            ? `حُجز مبلغ التأمين (${settled.amount} ل.س).`
            : `أُعيد مبلغ التأمين (${settled.amount} ل.س) ${
                settled.refundMethod ? METHOD_LABELS[settled.refundMethod] : ''
              }.`}
        </p>
      </div>
    )
  }

  const run = (cashReceivedConfirmed: boolean) => {
    settle.mutate(
      {
        orderId,
        orderItemId: report.orderItemId,
        payload: {
          conditionReportId: report.id,
          ...(cashReceivedConfirmed ? { cashReceivedConfirmed: true } : {}),
        },
      },
      {
        onError: (error) => {
          if (getErrorCode(error) === 'CASH_REFUND_CONFIRMATION_INVALID') setNeedsCash(true)
        },
      },
    )
  }

  // That answer is the cue for the checkbox, not a failure to display.
  const needsCashCue = getErrorCode(settle.error) === 'CASH_REFUND_CONFIRMATION_INVALID' && !needsCash

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        قرار الفحص:{' '}
        <span className="font-medium text-secondary">
          {report.insuranceDecision ? INSURANCE_DECISION_LABELS[report.insuranceDecision] : '—'}
        </span>
        {retained ? ' — سيُحجز مبلغ التأمين.' : ' — سيُعاد مبلغ التأمين للعميل.'}
      </p>

      {needsCash ? (
        <label className="flex min-h-11 items-center gap-2 text-sm text-secondary">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            disabled={settle.isPending}
            className="size-5"
          />
          أؤكد أن العميل استلم مبلغ الاسترداد نقدًا
        </label>
      ) : null}

      <InlineError error={needsCashCue ? null : settle.error} />

      <Button
        disabled={settle.isPending || (needsCash && !confirmed)}
        onClick={() => run(needsCash && confirmed)}
      >
        {settle.isPending ? 'جارٍ التسوية…' : 'تسوية التأمين'}
      </Button>
    </div>
  )
}
