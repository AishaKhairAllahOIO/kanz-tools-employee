import { COMPANY_LOCATION_ID } from '@/shared/config/env'

import { useDispatchOrder } from '../hooks/useWorkflow'

import { CompanyLocationNotice } from './CompanyLocationNotice'
import { ConfirmButton } from './ConfirmButton'
import { InlineError } from './InlineError'

/** Leave the company with the order. Disabled until every item is inspected. */
export function DispatchPanel({ orderId, ready }: { orderId: string; ready: boolean }) {
  const dispatch = useDispatchOrder(orderId)

  if (!COMPANY_LOCATION_ID) return <CompanyLocationNotice />
  const companyLocationId = COMPANY_LOCATION_ID

  return (
    <>
      <InlineError error={dispatch.error} />
      <ConfirmButton
        label="بدء التوصيل"
        confirmLabel="تأكيد الانطلاق"
        warning="سيُسجَّل الطلب كمُرسَل من موقع الشركة ولا يمكن التراجع عن ذلك."
        isPending={dispatch.isPending}
        disabled={!ready}
        onConfirm={() => dispatch.mutate({ companyLocationId })}
      />
      {!ready ? (
        <p className="text-sm text-muted">افحص كل القطع أولًا ليُفتح الانطلاق.</p>
      ) : null}
    </>
  )
}
