import { COMPANY_LOCATION_ID } from '@/shared/config/env'

import { useCompanyArrival } from '../hooks/useWorkflow'

import { CompanyLocationNotice } from './CompanyLocationNotice'
import { ConfirmButton } from './ConfirmButton'
import { InlineError } from './InlineError'

/** Record that the collected unit reached the company. Completes the return task. */
export function CompanyArrivalPanel({ taskId, unitId }: { taskId: string; unitId: string }) {
  const arrival = useCompanyArrival(taskId)

  if (!COMPANY_LOCATION_ID) return <CompanyLocationNotice />
  const companyLocationId = COMPANY_LOCATION_ID

  return (
    <>
      <InlineError error={arrival.error} />
      <ConfirmButton
        label="وصلت القطعة إلى الشركة"
        confirmLabel="تأكيد الوصول"
        warning="سيُسجَّل تسليم القطعة للشركة وتُغلق مهمة الإرجاع."
        isPending={arrival.isPending}
        onConfirm={() => arrival.mutate({ unitId, companyLocationId })}
      />
    </>
  )
}
