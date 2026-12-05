import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'

import { getErrorMessage, normalizeApiError } from '@/shared/api/errors'
import { Button } from '@/shared/components/Button'

import { gradeAllowsFindings, gradeRequiresDamage } from '../lib/inspectionLabels'
import {
  emptyInspectionForm,
  inspectionFormSchema,
  toCreateRequest,
  toFindingsRequest,
} from '../schemas/inspectionSchemas'
import type { InspectionFormValues } from '../schemas/inspectionSchemas'
import { INSPECTION_LIMITS } from '../types'
import type { CreateInspectionRequest, InsuranceDecision, ReturnInspectionRequest } from '../types'

import { ConditionGradePicker } from './ConditionGradePicker'
import { FindingsList } from './FindingsList'
import { InsuranceDecisionPicker } from './InsuranceDecisionPicker'

/**
 * The pre-delivery inspection form.
 *
 * Two behaviours worth knowing about:
 *
 * 1. The grade drives the rest of the form. Choosing "سليمة" hides both findings
 *    lists, because the server rejects that combination outright; choosing "تالفة"
 *    makes a damage entry mandatory. The lists are CLEARED when the grade changes
 *    to GOOD rather than merely hidden — hidden-but-submitted values are how a form
 *    sends something the user cannot see.
 *
 * 2. Submission is behind a confirmation step. There is no update and no delete
 *    endpoint for an inspection, so this is a one-way write and the employee is
 *    told so before it goes.
 *
 * The same form serves both stages. `stage="RETURN"` adds the insurance decision, a
 * required choice with no default, and hands `onSubmit` a `ReturnInspectionRequest`
 * — that payload is not posted here but embedded in `return-pickup` by the caller.
 */
interface InspectionFormBaseProps {
  isPending: boolean
  error: unknown
  /** Overrides for the final button and the confirmation notice. */
  submitLabel?: string
  confirmLabel?: string
  confirmNotice?: string
}

type InspectionFormProps = InspectionFormBaseProps &
  (
    | { stage?: 'PRE_DELIVERY'; onSubmit: (payload: CreateInspectionRequest) => Promise<unknown> }
    | { stage: 'RETURN'; onSubmit: (payload: ReturnInspectionRequest) => Promise<unknown> }
  )

/** Codes this form phrases in terms of what the employee should do next. */
const INSPECTION_ERROR_OVERRIDES: Record<string, string> = {
  PRE_DELIVERY_CUSTODY_REQUIRED:
    'لا يمكن تسجيل الفحص الآن: الطلب أو القطعة ليسا في الحالة التي تسمح بالفحص. تحقّق من أن الطلب لم يُرسل بعد.',
  CONDITION_REPORT_ALREADY_EXISTS: 'سُجّل فحص لهذه القطعة من قبل. أعد تحميل الصفحة لعرضه.',
  CONDITION_FINDINGS_CONFLICT: 'الدرجة لا تتوافق مع البنود المُدخلة. راجع الحقول.',
  INSPECTION_TASK_NOT_ASSIGNED: 'هذه القطعة غير مُسندة إليك.',
}

export function InspectionForm(props: InspectionFormProps) {
  const {
    isPending,
    error,
    submitLabel = 'حفظ الفحص',
    confirmLabel = 'تأكيد الحفظ',
    confirmNotice = 'لا يمكن تعديل الفحص أو حذفه بعد حفظه. راجع ما أدخلته، ثم اضغط «تأكيد الحفظ».',
  } = props
  const isReturn = props.stage === 'RETURN'

  const [isConfirming, setIsConfirming] = useState(false)
  const [decision, setDecision] = useState<InsuranceDecision | null>(null)
  const [decisionError, setDecisionError] = useState<string | undefined>()

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<InspectionFormValues>({
    resolver: zodResolver(inspectionFormSchema),
    mode: 'onTouched',
    defaultValues: emptyInspectionForm,
  })

  const damage = useFieldArray({ control, name: 'damageFindings' })
  const missing = useFieldArray({ control, name: 'missingComponents' })

  // useWatch, not the form's own watch helper: that one returns a fresh function
  // every render, which React Compiler cannot memoize, and it opts the whole
  // component out of compilation.
  const grade = useWatch({ control, name: 'conditionGrade' })
  const showFindings = gradeAllowsFindings(grade)

  // Clear what the employee can no longer see, so nothing invisible is submitted.
  useEffect(() => {
    if (!showFindings) {
      setValue('damageFindings', [], { shouldValidate: false })
      setValue('missingComponents', [], { shouldValidate: false })
    }
  }, [showFindings, setValue])

  const submit = handleSubmit(async (values) => {
    // A return inspection is incomplete without a decision, and there is no default.
    if (isReturn && !decision) {
      setDecisionError('اختر قرار التأمين قبل المتابعة.')
      return
    }

    // Valid, but not yet sent: the first press asks, the second commits.
    if (!isConfirming) {
      setIsConfirming(true)
      return
    }

    if (props.stage === 'RETURN') {
      if (decision) await props.onSubmit({ ...toFindingsRequest(values), insuranceDecision: decision })
      return
    }

    await props.onSubmit(toCreateRequest(values))
  })

  const formError = error
    ? (INSPECTION_ERROR_OVERRIDES[normalizeApiError(error).code ?? ''] ?? getErrorMessage(error))
    : null

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <ConditionGradePicker
        name="conditionGrade"
        value={grade}
        onChange={(next) => {
          setValue('conditionGrade', next, { shouldValidate: true })
          setIsConfirming(false)
        }}
        disabled={isPending}
        error={errors.conditionGrade?.message}
        describedBy={errors.conditionGrade ? 'grade-error' : undefined}
      />

      {showFindings ? (
        <>
          <FindingsList
            legend="الأعطال"
            hint={
              gradeRequiresDamage(grade)
                ? 'إلزامي مع الدرجة «تالفة» — سجّل عطلاً واحداً على الأقل.'
                : 'اختياري. سطر لكل عطل.'
            }
            fields={damage.fields}
            registerRow={(index) => register(`damageFindings.${index}.value`)}
            onAdd={() => damage.append({ value: '' })}
            onRemove={(index) => damage.remove(index)}
            addLabel="إضافة عطل"
            placeholder="مثال: خدش على الغطاء الخلفي"
            disabled={isPending}
            rowErrors={damage.fields.map(
              (_, index) => errors.damageFindings?.[index]?.value?.message,
            )}
            listError={errors.damageFindings?.root?.message ?? errors.damageFindings?.message}
          />

          <FindingsList
            legend="المكوّنات الناقصة"
            hint="اختياري. سطر لكل مكوّن."
            fields={missing.fields}
            registerRow={(index) => register(`missingComponents.${index}.value`)}
            onAdd={() => missing.append({ value: '' })}
            onRemove={(index) => missing.remove(index)}
            addLabel="إضافة مكوّن ناقص"
            placeholder="مثال: المفتاح السداسي"
            disabled={isPending}
            rowErrors={missing.fields.map(
              (_, index) => errors.missingComponents?.[index]?.value?.message,
            )}
            listError={
              errors.missingComponents?.root?.message ?? errors.missingComponents?.message
            }
          />
        </>
      ) : (
        <p className="rounded-lg border border-border bg-surface-soft/60 p-3 text-sm text-muted">
          الدرجة «سليمة» تعني أن القطعة بلا أعطال ولا نواقص، فحقول البنود غير متاحة. غيّر الدرجة
          إن كان هناك ما يُسجَّل.
        </p>
      )}

      <TextAreaField
        label="وصف الحالة"
        hint="اختياري. وصف عام لحالة القطعة."
        placeholder="مثال: تعمل بشكل طبيعي، آثار استعمال واضحة على الهيكل."
        error={errors.conditionDescription?.message}
        disabled={isPending}
        {...register('conditionDescription')}
      />

      <TextAreaField
        label="ملاحظات"
        hint="اختياري. أي ملاحظة إضافية."
        placeholder="مثال: سُلّمت القطعة بحقيبتها الأصلية."
        error={errors.notes?.message}
        disabled={isPending}
        {...register('notes')}
      />

      {formError ? (
        <p
          role="alert"
          className="rounded-lg border border-error/30 bg-error/5 p-3 text-sm text-error"
        >
          {formError}
        </p>
      ) : null}

      {isReturn ? (
        <InsuranceDecisionPicker
          name="insuranceDecision"
          value={decision}
          onChange={(next) => {
            setDecision(next)
            setDecisionError(undefined)
            setIsConfirming(false)
          }}
          disabled={isPending}
          error={decisionError}
        />
      ) : null}

      {isConfirming ? (
        <div
          role="status"
          className="rounded-lg border border-primary/40 bg-primary-soft p-3 text-sm text-secondary"
        >
          {confirmNotice}
        </div>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'جارٍ الحفظ…' : isConfirming ? confirmLabel : submitLabel}
        </Button>

        {isConfirming ? (
          <Button variant="secondary" onClick={() => setIsConfirming(false)} disabled={isPending}>
            رجوع للتعديل
          </Button>
        ) : null}
      </div>
    </form>
  )
}

/** A labelled textarea, matching the field styling used across the app. */
interface TextAreaFieldProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  hint?: string
  error?: string
  ref?: React.Ref<HTMLTextAreaElement>
}

function TextAreaField({ label, hint, error, ref, ...props }: TextAreaFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-muted">
        {label}
        <textarea
          {...props}
          ref={ref}
          rows={3}
          maxLength={INSPECTION_LIMITS.maxTextLength}
          aria-invalid={error ? true : undefined}
          className={[
            'mt-1.5 block w-full resize-y rounded-lg border bg-card px-3 py-2.5 text-base text-secondary',
            'placeholder:text-faint',
            'transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
            error ? 'border-error' : 'border-border-strong focus:border-primary',
          ].join(' ')}
        />
      </label>

      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
      {error ? <p className="text-sm text-error">{error}</p> : null}
    </div>
  )
}
