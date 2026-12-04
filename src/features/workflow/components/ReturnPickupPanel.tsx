import { useState } from 'react'

import { InspectionForm } from '@/features/inspections'
import type { ReturnInspectionRequest } from '@/features/inspections'
import { Button } from '@/shared/components/Button'
import { COMPANY_LOCATION_ID } from '@/shared/config/env'

import { useReturnPickup } from '../hooks/useWorkflow'

import { CompanyLocationNotice } from './CompanyLocationNotice'
import { ConfirmButton } from './ConfirmButton'
import { InlineError } from './InlineError'

/**
 * Collect the unit from the customer: either inspect and take it, or report it missing.
 *
 * The two outcomes are different commands with opposite body rules (PICKED_UP needs
 * the inspection, MISSING forbids it), so the choice comes first and only then does
 * the matching UI appear. "Missing" cannot be corrected afterwards, hence its
 * confirmation step.
 */
interface ReturnPickupPanelProps {
  taskId: string
  orderId: string
  unitId: string
}

type Mode = 'choose' | 'inspect'

export function ReturnPickupPanel({ taskId, orderId, unitId }: ReturnPickupPanelProps) {
  const pickup = useReturnPickup(taskId, orderId)
  const [mode, setMode] = useState<Mode>('choose')

  if (!COMPANY_LOCATION_ID) return <CompanyLocationNotice />
  const companyLocationId = COMPANY_LOCATION_ID

  if (mode === 'inspect') {
    return (
      <div className="flex flex-col gap-3">
        <InspectionForm
          stage="RETURN"
          isPending={pickup.isPending}
          error={pickup.error}
          submitLabel="حفظ الفحص واستلام القطعة"
          confirmLabel="تأكيد الاستلام"
          confirmNotice="سيُحفظ فحص الإرجاع ويُسجَّل استلام القطعة، ولا يمكن تعديل ذلك لاحقًا. إذا كان القرار «سليمة» فسيُسجَّل إرجاع مبلغ التأمين للعميل (نقدًا إن كان الدفع نقديًا)، فسلّمه إياه قبل التأكيد."
          onSubmit={async (inspection: ReturnInspectionRequest) => {
            await pickup.mutateAsync({ unitId, companyLocationId, outcome: 'PICKED_UP', inspection })
          }}
        />
        <Button variant="ghost" disabled={pickup.isPending} onClick={() => setMode('choose')}>
          رجوع
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <InlineError error={pickup.error} />
      <Button onClick={() => setMode('inspect')}>استلمت القطعة — ابدأ الفحص</Button>
      <ConfirmButton
        variant="danger"
        label="القطعة غير موجودة عند العميل"
        confirmLabel="تأكيد: القطعة مفقودة"
        warning="سيُسجَّل أن القطعة مفقودة ولا يمكن تصحيح ذلك من التطبيق. تأكد قبل المتابعة."
        isPending={pickup.isPending}
        onConfirm={() => pickup.mutate({ unitId, companyLocationId, outcome: 'MISSING' })}
      />
    </div>
  )
}
