import { useState } from 'react'

import { getErrorCode } from '@/shared/api/errors'

import { useHandoverOrder } from '../hooks/useWorkflow'

import { ConfirmButton } from './ConfirmButton'
import { InlineError } from './InlineError'

/**
 * Hand the order to the customer.
 *
 * The employee cannot read the order, so the payment method is unknown up front. The
 * first attempt therefore sends `{}`, which is exactly right for an online-paid order.
 * If the server answers FULL_CASH_COLLECTION_REQUIRED the order is a cash one, and
 * only then does the screen ask for the confirmation ("تم الدفع"). Showing cash
 * fields to everyone would invite sending them for an online order, which is its own
 * error (CASH_COLLECTION_NOT_APPLICABLE).
 */
export function HandoverPanel({ orderId }: { orderId: string }) {
  const handover = useHandoverOrder(orderId)
  const [needsCash, setNeedsCash] = useState(false)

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

  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="rounded-lg border border-primary/40 bg-primary-soft p-3 text-sm text-secondary">
        هذا الطلب مدفوع نقدًا. حصّل كامل المبلغ من العميل ثم اضغط «تم الدفع».
      </p>

      <InlineError error={handover.error} />

      <ConfirmButton
        label="تم الدفع"
        confirmLabel="تأكيد: استلمت المبلغ كاملًا"
        warning="سيُسجَّل أنك استلمت كامل المبلغ نقدًا وأن الطلب سُلِّم، ولا يمكن التراجع عن ذلك."
        isPending={handover.isPending}
        onConfirm={() => run({ cashPaymentReceived: true, currency: 'SYP' })}
      />
    </div>
  )
}
