import { Navigate, useParams } from 'react-router-dom'

import { HeaderActions } from '@/features/account'
import { getErrorMessage } from '@/shared/api/errors'
import { AppBar } from '@/shared/components/AppBar'
import { ErrorState } from '@/shared/components/ErrorState'
import { LoadingScreen } from '@/shared/components/LoadingScreen'
import { paths } from '@/shared/config/paths'
import { formatDateTime } from '@/shared/lib/formatDateTime'

import { InspectionSummary } from '../components/InspectionSummary'
import { useInspection } from '../hooks/useInspections'
import { INSPECTION_STAGE_LABELS } from '../lib/inspectionLabels'

/**
 * One recorded inspection, read-only.
 *
 * Serves both stages. A RETURN inspection shows its insurance decision, which a
 * pre-delivery one never has.
 */
export function InspectionDetailPage() {
  const { inspectionId } = useParams<{ inspectionId: string }>()

  if (!inspectionId) return <Navigate to={paths.tasks} replace />

  return <InspectionDetail inspectionId={inspectionId} />
}

function InspectionDetail({ inspectionId }: { inspectionId: string }) {
  const inspection = useInspection(inspectionId)

  if (inspection.isPending) {
    return (
      <div className="min-h-dvh bg-surface">
        <AppBar title="تفاصيل الفحص" backTo={paths.tasks} actions={<HeaderActions />} />
        <LoadingScreen label="جارٍ تحميل الفحص…" />
      </div>
    )
  }

  if (inspection.isError) {
    return (
      <div className="min-h-dvh bg-surface">
        <AppBar title="تفاصيل الفحص" backTo={paths.tasks} actions={<HeaderActions />} />
        <main className="mx-auto w-full max-w-3xl px-4 py-6">
          <ErrorState
            message={getErrorMessage(inspection.error)}
            onRetry={() => {
              void inspection.refetch()
            }}
          />
        </main>
      </div>
    )
  }

  const { data } = inspection

  return (
    <div className="min-h-dvh bg-surface">
      <AppBar
          title={INSPECTION_STAGE_LABELS[data.stage]}
          backTo={paths.tasks}
          actions={<HeaderActions />}
        />

      <main className="mx-auto w-full max-w-3xl px-4 py-4 pb-10">
        <InspectionSummary inspection={data}>
          <dl className="mt-3 flex flex-col gap-2 text-sm">
            <div className="flex gap-2">
              <dt className="shrink-0 text-muted">وقت الفحص:</dt>
              <dd className="text-secondary">{formatDateTime(data.inspectedAt)}</dd>
            </div>
          </dl>
        </InspectionSummary>
      </main>
    </div>
  )
}
