import { useState } from 'react'

import { getErrorCode } from '@/shared/api/errors'
import { Button } from '@/shared/components/Button'

import { useHandoverOrder } from '../hooks/useWorkflow'

import { ConfirmButton } from './ConfirmButton'
import { InlineError } from './InlineError'

/**
 * Hand the order to the customer.
 *
 * The employee cannot read the order, so the payment method is unknown up front. The
 * first attempt therefore sends `{}`, which is exactly right for an online-paid order.
 * If the server answers FULL_CASH_COLLECTION_REQUIRED the order is a cash one, and
 * only then does the screen ask for the amount and the confirmation. Showing cash
 * fields to everyone would invite sending them for an online order, which is its own
 * error (CASH_COLLECTION_NOT_APPLICABLE).
 */
const AMOUNT_PATTERN = /^\d{1,10}(\.\d{1,2})?$/

export function HandoverPanel({ orderId }: { orderId: string }) {
  const handover = useHandoverOrder(orderId)
  const [needsCash, setNeedsCash] = useState(false)
  const [amount, setAmount] = useState('')
  const [received, setReceived] = useState(false)
  const [amountError, setAmountError] = useState<string | undefined>()

  const run = (payload: Parameters<typeof handover.mutate>[0]) => {
    handover.mutate(payload, {
      onError: (error) => {
        if (getErrorCode(error) === 'FULL_CASH_COLLECTION_REQUIRED') setNeedsCash(true)
      },
    })
  }

  // The "cash needed" answer is the prompt for the next step, not an error to show.
  const shownError =
    handover.error && getErrorCode(handover.error) === 'FULL_CASH_COLLECTION_REQUIRED' && !needsCash
      ? null
      : handover.error

  if (!needsCash) {
    return (
      <>
        <InlineError error={shownError} />
        <ConfirmButton
          label="تسليم الطلب للعميل"
          confirmLabel="تأكيد التسليم"
          warning="سيُسجَّل الطلب كمُسلَّم ولا يمكن التراجع عن ذلك."
          isPending={handover.isPending}
          onConfirm={() => run({})}
        />
      </>
    )
  }

  const submitCash = () => {
    const normalized = amount.trim()
    if (!AMOUNT_PATTERN.test(normalized)) {
      setAmountError('أدخل المبلغ بالأرقام، مع منزلتين عشريتين كحدٍّ أقصى.')
      return
    }
    if (!received) {
      setAmountError('أكّد استلام المبلغ نقدًا أولًا.')
      return
    }
    setAmountError(undefined)
    run({ cashPaymentReceived: true, amount: normalized, currency: 'SYP' })
  }

  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="rounded-lg border border-primary/40 bg-primary-soft p-3 text-sm text-secondary">
        هذا الطلب مدفوع نقدًا. حصّل كامل المبلغ من العميل ثم أدخله هنا — يجب أن يطابق إجمالي الطلب تمامًا.
      </p>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-muted">المبلغ المُستلَم (ل.س)</span>
        <input
          dir="ltr"
          inputMode="decimal"
          value={amount}
          onChange={(event) => {
            setAmount(event.target.value)
            setAmountError(undefined)
          }}
          disabled={handover.isPending}
          placeholder="0.00"
          className="min-h-11 rounded-lg border border-border bg-white px-3 text-start"
        />
      </label>

      <label className="flex min-h-11 items-center gap-2 text-sm text-secondary">
        <input
          type="checkbox"
          checked={received}
          onChange={(event) => {
            setReceived(event.target.checked)
            setAmountError(undefined)
          }}
          disabled={handover.isPending}
          className="size-5"
        />
        استلمت المبلغ كاملًا نقدًا
      </label>

      {amountError ? <p className="text-sm text-error">{amountError}</p> : null}
      <InlineError error={handover.error} />

      <Button disabled={handover.isPending} onClick={submitCash}>
        {handover.isPending ? 'جارٍ التنفيذ…' : 'تأكيد التسليم واستلام المبلغ'}
      </Button>
    </div>
  )
}
