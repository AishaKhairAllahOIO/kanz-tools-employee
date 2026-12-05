import type { OrderPayment } from '@/features/tasks'
import { getErrorCode } from '@/shared/api/errors'
import { Button } from '@/shared/components/Button'

import { useHandoverOrder } from '../hooks/useWorkflow'

import { ConfirmButton } from './ConfirmButton'
import { InlineError } from './InlineError'

/**
 * Hand the order to the customer.
 *
 * The server tells the screen how the order is paid (`paymentMethod`, `paymentStatus`,
 * `amountDue` on the task), so the employee never types a number:
 *
 *   cash, still pending   ONE button, "تم الدفع", and no figure on screen. The amount
 *                         sent is the server's own `amountDue`, and the server checks it
 *                         against the order total again before recording anything — so
 *                         what is verified is always the real price.
 *   paid online / paid    nothing to collect; a plain handover, sending no cash fields
 *                         (sending them for an online order is CASH_COLLECTION_NOT_APPLICABLE).
 *
 * While the request runs the screen says it is verifying the payment; the handover is
 * only shown as done once the server has confirmed it.
 */
interface HandoverPanelProps {
  orderId: string
  payment: OrderPayment | null
}

export function HandoverPanel({ orderId, payment }: HandoverPanelProps) {
  const handover = useHandoverOrder(orderId)

  const mustCollectCash =
    payment?.method === 'CASH' && payment.status === 'PENDING' && payment.amountDue !== null

  // The server refuses a cash handover whose amount is not the order total. Seeing that
  // here means the figure on screen is out of date or differs from the order: say so
  // instead of showing a bare code.
  const amountRejected = getErrorCode(handover.error) === 'FULL_CASH_COLLECTION_REQUIRED'

  if (mustCollectCash && payment.amountDue !== null) {
    const amountDue = payment.amountDue

    return (
      <div className="flex flex-col gap-3">
        {handover.isPending ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted">
            <span className="size-4 animate-spin rounded-full border-2 border-border border-t-primary" />
            جارٍ التحقق من الدفع وتسجيل التسليم…
          </p>
        ) : null}

        {amountRejected ? (
          <p role="alert" className="rounded-lg border border-error/30 bg-error/5 p-3 text-sm text-error">
            تعذّر التحقق من الدفع: المبلغ لا يطابق إجمالي الطلب لدى النظام. حدّث الصفحة، وإن تكرر ذلك فراجع الإدارة.
          </p>
        ) : (
          <InlineError error={handover.error} />
        )}

        <Button
          disabled={handover.isPending}
          onClick={() => handover.mutate({ cashPaymentReceived: true, amount: amountDue, currency: 'SYP' })}
        >
          {handover.isPending ? 'جارٍ التحقق…' : 'تم الدفع'}
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {payment?.status === 'PAID' || payment?.method === 'ONLINE_MOCK' ? (
        <p className="rounded-lg border border-success/30 bg-success/5 p-3 text-sm text-success">
          الدفع مؤكَّد مسبقًا. لا يوجد مبلغ للتحصيل.
        </p>
      ) : null}

      <InlineError error={handover.error} />

      <ConfirmButton
        label="تسليم الطلب للعميل"
        confirmLabel="تأكيد التسليم"
        warning="سيُسجَّل الطلب كمُسلَّم ولا يمكن التراجع عن ذلك."
        isPending={handover.isPending}
        onConfirm={() => handover.mutate({})}
      />
    </div>
  )
}
