import {
  CONDITION_GRADE_BADGE,
  CONDITION_GRADE_LABELS,
  INSPECTION_STAGE_LABELS,
  INSURANCE_DECISION_LABELS,
} from '../lib/inspectionLabels'
import type { ConditionInspection } from '../types'

/**
 * A recorded inspection, read-only.
 *
 * The same component serves the "already inspected" branch of the form page and the
 * standalone detail page — an inspection cannot be edited, so there is only ever
 * one way to present it.
 *
 * The insurance decision and pickup task appear only on a RETURN inspection; the
 * pre-delivery endpoint writes both as null.
 */
interface InspectionSummaryProps {
  inspection: ConditionInspection
  /** Rendered under the header — the page supplies its own ids and timestamps. */
  children?: React.ReactNode
}

export function InspectionSummary({ inspection, children }: InspectionSummaryProps) {
  const hasFindings =
    inspection.damageFindings.length > 0 || inspection.missingComponents.length > 0

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-xl border border-border bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-secondary">
            {INSPECTION_STAGE_LABELS[inspection.stage]}
          </h2>

          <span
            className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${CONDITION_GRADE_BADGE[inspection.conditionGrade]}`}
          >
            {CONDITION_GRADE_LABELS[inspection.conditionGrade]}
          </span>
        </div>

        {children}
      </section>

      {hasFindings ? (
        <section className="rounded-xl border border-border bg-white p-4">
          {inspection.damageFindings.length > 0 ? (
            <div>
              <h3 className="text-sm font-semibold text-secondary">الأعطال</h3>
              <ul className="mt-2 flex flex-col gap-1.5">
                {inspection.damageFindings.map((finding, index) => (
                  <li key={index} className="flex gap-2 text-sm text-secondary">
                    <span aria-hidden="true" className="text-error">
                      •
                    </span>
                    <span>{finding}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {inspection.missingComponents.length > 0 ? (
            <div className={inspection.damageFindings.length > 0 ? 'mt-4' : undefined}>
              <h3 className="text-sm font-semibold text-secondary">المكوّنات الناقصة</h3>
              <ul className="mt-2 flex flex-col gap-1.5">
                {inspection.missingComponents.map((component, index) => (
                  <li key={index} className="flex gap-2 text-sm text-secondary">
                    <span aria-hidden="true" className="text-muted">
                      •
                    </span>
                    <span>{component}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      {inspection.conditionDescription || inspection.notes ? (
        <section className="flex flex-col gap-4 rounded-xl border border-border bg-white p-4">
          {inspection.conditionDescription ? (
            <div>
              <h3 className="text-sm font-semibold text-secondary">وصف الحالة</h3>
              <p className="mt-1 text-sm whitespace-pre-line text-secondary">
                {inspection.conditionDescription}
              </p>
            </div>
          ) : null}

          {inspection.notes ? (
            <div>
              <h3 className="text-sm font-semibold text-secondary">ملاحظات</h3>
              <p className="mt-1 text-sm whitespace-pre-line text-secondary">{inspection.notes}</p>
            </div>
          ) : null}
        </section>
      ) : null}

      {inspection.insuranceDecision ? (
        <section className="rounded-xl border border-border bg-white p-4">
          <h3 className="text-sm font-semibold text-secondary">قرار التأمين</h3>
          <p className="mt-1 text-sm text-secondary">
            {INSURANCE_DECISION_LABELS[inspection.insuranceDecision]}
          </p>
        </section>
      ) : null}

      {/*
        Evidence is rendered only when present. The backend returns the array but has
        no upload endpoint, so anything recorded through this app always has none —
        an empty "photos" section would read as a broken feature rather than an
        absent one.
      */}
      {inspection.evidence.length > 0 ? (
        <section className="rounded-xl border border-border bg-white p-4">
          <h3 className="text-sm font-semibold text-secondary">
            المرفقات ({inspection.evidence.length})
          </h3>
          <ul className="mt-2 flex flex-col gap-1.5">
            {inspection.evidence.map((item) => (
              <li key={item.id} className="text-sm text-muted">
                <bdi dir="ltr" className="font-mono text-xs">
                  {item.mimeType ?? 'ملف'}
                </bdi>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
