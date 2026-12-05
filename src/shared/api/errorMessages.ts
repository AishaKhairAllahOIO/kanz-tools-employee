import type { ErrorCode } from '@/shared/types/api'

/**
 * User-facing Arabic copy, keyed by the API's stable `error.code`.
 *
 * The server's own `message` is never rendered: it is English, written for a
 * developer, and the contract tells clients to branch on `code`, not on text.
 * Everything the employee reads is owned here.
 *
 * A context-specific screen may override an entry — for example login phrases
 * INVALID_CREDENTIALS around the two fields it actually has. This file is the
 * fallback that always applies.
 */
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  /* generic ---------------------------------------------------------------- */
  VALIDATION_ERROR: 'البيانات المُدخلة غير صالحة. راجع الحقول وحاول مرة أخرى.',
  BAD_REQUEST: 'تعذّر تنفيذ الطلب. حاول مرة أخرى.',
  UNAUTHORIZED: 'انتهت صلاحية الجلسة. سجّل الدخول من جديد.',
  FORBIDDEN: 'لا تملك صلاحية الوصول إلى هذا المحتوى.',
  NOT_FOUND: 'العنصر المطلوب غير موجود.',
  CONFLICT: 'تغيّرت حالة العنصر. أعد تحميل الصفحة وحاول مرة أخرى.',
  TOO_MANY_REQUESTS: 'طلبات كثيرة خلال وقت قصير. انتظر قليلاً ثم حاول مجدداً.',
  SERVICE_UNAVAILABLE: 'الخدمة غير متاحة حالياً. حاول بعد قليل.',
  INTERNAL_ERROR: 'حدث خطأ في الخادم. حاول مرة أخرى.',

  /* auth ------------------------------------------------------------------- */
  INVALID_CREDENTIALS: 'رقم الموبايل أو كلمة السر غير صحيحة.',
  PHONE_NOT_VERIFIED: 'الحساب غير موثّق. راجع الإدارة لتوثيق رقم الموبايل.',
  ACCOUNT_DISABLED: 'الحساب معطّل. راجع الإدارة.',
  PHONE_ALREADY_REGISTERED: 'رقم الموبايل مسجّل مسبقاً.',
  PASSWORD_MISMATCH: 'كلمتا السر غير متطابقتين.',
  RESET_TOKEN_INVALID: 'انتهت صلاحية رمز إعادة التعيين. ابدأ عملية الاستعادة من جديد.',
  REFRESH_TOKEN_INVALID: 'انتهت صلاحية الجلسة. سجّل الدخول من جديد.',
  REFRESH_TOKEN_EXPIRED: 'انتهت صلاحية الجلسة. سجّل الدخول من جديد.',
  REFRESH_TOKEN_REUSE: 'أُنهيت الجلسة لأسباب أمنية. سجّل الدخول من جديد.',
  UNAUTHENTICATED: 'انتهت صلاحية الجلسة. سجّل الدخول من جديد.',

  /* otp -------------------------------------------------------------------- */
  OTP_INVALID: 'رمز التحقق غير صحيح.',
  OTP_EXPIRED: 'انتهت صلاحية رمز التحقق. اطلب رمزاً جديداً.',
  OTP_ALREADY_USED: 'تم استخدام رمز التحقق من قبل. اطلب رمزاً جديداً.',
  OTP_ATTEMPTS_EXCEEDED: 'تجاوزت عدد المحاولات المسموح بها. انتظر قليلاً ثم حاول مجدداً.',
  OTP_DELIVERY_FAILED: 'تعذّر إرسال رمز التحقق. حاول بعد قليل.',

  /* rate limiting ---------------------------------------------------------- */
  RATE_LIMITED: 'طلبات كثيرة خلال وقت قصير. انتظر قليلاً ثم حاول مجدداً.',
  AUTH_RATE_LIMIT_UNAVAILABLE: 'الخدمة غير متاحة حالياً. حاول بعد قليل.',

  /* pagination ------------------------------------------------------------- */
  INVALID_CURSOR: 'تعذّر تحميل الصفحة التالية. أعد تحميل القائمة.',

  /* employee scope --------------------------------------------------------- */
  EMPLOYEE_PROFILE_REQUIRED: 'حساب الموظف غير مفعّل. راجع الإدارة.',
  EMPLOYEE_NOT_ELIGIBLE: 'حساب الموظف غير مؤهّل لتنفيذ هذه العملية. راجع الإدارة.',
  TASK_NOT_ASSIGNED: 'هذه المهمة غير مُسندة إليك.',
  DELIVERY_TASK_NOT_FOUND: 'المهمة غير موجودة أو غير مُسندة إليك.',
  ORDER_NOT_FOUND: 'الطلب غير موجود أو غير مُسند إليك.',
  ORDER_ITEM_NOT_FOUND: 'عنصر الطلب غير موجود.',

  /* condition inspections -------------------------------------------------- */
  INSPECTION_ACTOR_NOT_ELIGIBLE: 'حسابك غير مؤهّل لتسجيل الفحوصات. راجع الإدارة.',
  INSPECTION_PERMISSION_REQUIRED: 'لا تملك صلاحية تسجيل الفحوصات.',
  INSPECTION_TASK_NOT_ASSIGNED: 'هذه القطعة غير مُسندة إليك.',
  INSPECTION_UNIT_NOT_FOUND: 'القطعة المطلوب فحصها غير موجودة.',
  PRE_DELIVERY_CUSTODY_REQUIRED:
    'لا يمكن تسجيل الفحص الآن. يُسجَّل الفحص قبل إرسال الطلب فقط، وبعد استلام القطعة في الشركة.',
  CONDITION_REPORT_ALREADY_EXISTS: 'سُجّل فحص لهذه القطعة من قبل، ولا يمكن تعديله.',
  CONDITION_REPORT_NOT_FOUND: 'الفحص غير موجود أو خارج نطاق صلاحيتك.',
  CONDITION_FINDINGS_CONFLICT: 'درجة الحالة لا تتوافق مع البنود المُدخلة. راجع الحقول.',

  /* workflow — outbound (dispatch, handover) --------------------- */
  CASH_COLLECTION_NOT_APPLICABLE:
    'هذا الطلب مدفوع إلكترونياً، فلا يُحصَّل مبلغ نقدي. أكّد التسليم دون مبلغ.',
  COMPANY_CUSTODY_REQUIRED: 'إحدى القطع ليست في عهدة الشركة بعد. لا يمكن إرسال الطلب.',
  COMPANY_ORIGIN_REQUIRED: 'موقع الشركة المحدد غير صالح كنقطة انطلاق.',
  CUSTOMER_DESTINATION_REQUIRED: 'لا يوجد عنوان تسليم مسجّل لهذا الطلب. راجع الإدارة.',
  DELIVERY_ZONE_CHANGED: 'تغيّرت منطقة التوصيل بعد إتمام الطلب. راجع الإدارة.',
  DISPATCH_EVIDENCE_REQUIRED: 'لا يمكن تأكيد التسليم قبل إرسال الطلب.',
  FULL_CASH_COLLECTION_REQUIRED:
    'يجب تحصيل المبلغ كاملاً نقداً، وأن يطابق المبلغ المُدخل إجمالي الطلب تماماً.',
  ONLINE_PAYMENT_REQUIRED: 'الدفع الإلكتروني لهذا الطلب غير مكتمل. لا يمكن تسليمه الآن.',
  OUTBOUND_TRANSITION_CONFLICT: 'حالة الطلب لا تسمح بهذه الخطوة الآن. أعد تحميل الصفحة.',
  OUTBOUND_TASK_NOT_ASSIGNED: 'هذا الطلب غير مُسند إليك.',
  PAYMENT_ORDER_MISMATCH: 'بيانات الدفع لا تطابق الطلب. راجع الإدارة.',
  PRE_DELIVERY_INSPECTION_REQUIRED: 'افحص كل قطع الطلب قبل إرساله.',
  TECHNICIAN_COMPLETION_UNAVAILABLE:
    'الطلب يتضمن زيارة فنّي لم تكتمل بعد، لذا لا يمكن إتمامه الآن.',

  /* workflow — return custody ------------------------------------ */
  COMPANY_LOCATION_REQUIRED: 'موقع الشركة المحدد غير صالح.',
  RETURN_ACTOR_NOT_ELIGIBLE: 'حسابك غير مؤهّل لتنفيذ الإرجاع. راجع الإدارة.',
  RETURN_ADDRESS_NOT_VERIFIED: 'عنوان الاستلام لا يطابق عنوان التسليم المسجّل. راجع الإدارة.',
  RETURN_ASSIGNMENT_CONFLICT: 'إسناد مهمة الإرجاع غير مكتمل. راجع الإدارة.',
  RETURN_EVENT_ALREADY_RECORDED: 'سُجّلت هذه الخطوة من قبل لهذه القطعة.',
  RETURN_INSPECTION_OUTCOME_MISMATCH: 'الفحص مطلوب عند الاستلام فقط، ولا يُرسَل مع «مفقودة».',
  RETURN_INSPECTION_REQUIRED: 'فحص الإرجاع مطلوب ولم يُسجَّل بعد.',
  RETURN_ORDER_NOT_ELIGIBLE: 'حالة الطلب لا تسمح بالإرجاع الآن.',
  RETURN_PICKUP_CONFLICT: 'سبق تسجيل نتيجة لهذه المهمة ولا يمكن تغييرها. راجع الإدارة.',
  RETURN_PICKUP_REQUIRED: 'سجّل استلام القطعة من العميل أولاً.',
  RETURN_TASKS_INCOMPLETE: 'مهام الإرجاع الأخرى لهذا الطلب لم تكتمل بعد.',
  RETURN_TASK_NOT_ASSIGNED: 'مهمة الإرجاع غير مُسندة إليك.',
  RETURN_TASK_NOT_ELIGIBLE: 'هذه المهمة لا تقبل هذه الخطوة في حالتها الحالية.',
  RETURN_TASK_NOT_FOUND: 'مهمة الإرجاع غير موجودة.',
  RETURN_UNIT_MISMATCH: 'القطعة لا تطابق مهمة الإرجاع.',
  RETURN_UNIT_NOT_FOUND: 'القطعة غير موجودة.',
  SUCCESSFUL_HANDOVER_REQUIRED: 'لا يمكن الإرجاع قبل أن يُسلَّم الطلب للعميل.',
  EMPLOYEE_NOT_FOUND: 'ملف الموظف غير موجود. راجع الإدارة.',

  /* workflow — insurance settlement ------------------------------ */
  CASH_REFUND_CONFIRMATION_INVALID: 'تأكيد التسليم النقدي غير صحيح لهذه التسوية.',
  IDEMPOTENCY_KEY_REQUIRED: 'تعذّر إتمام التسوية. أعد المحاولة.',
  IDEMPOTENCY_KEY_REUSED: 'تعذّر إتمام التسوية بسبب تعارض في الطلب. أعد المحاولة.',
  INITIAL_INSURANCE_DECISION_REQUIRED: 'لا يوجد فحص إرجاع بقرار تأمين لهذه القطعة.',
  INSURANCE_ALREADY_SETTLED: 'سُوِّي تأمين هذه القطعة من قبل.',
  ORDER_NOT_SETTLEABLE: 'حالة الطلب لا تسمح بتسوية التأمين الآن.',
  ORIGINAL_PAID_PAYMENT_REQUIRED:
    'لا توجد دفعة مدفوعة لهذا الطلب يمكن التسوية منها. راجع الإدارة.',
  RETENTION_HAS_NO_REFUND: 'قرار «حجز التأمين» لا يتضمن مبلغاً يُسلَّم للعميل.',
  SETTLEMENT_ACTOR_NOT_ELIGIBLE: 'حسابك غير مؤهّل لتسوية التأمين. راجع الإدارة.',
  SETTLEMENT_TASK_NOT_ASSIGNED: 'هذه القطعة غير مُسندة إليك.',

  /* technician visit --------------------------------------------- */
  TECHNICIAN_VISIT_NOT_FOUND: 'لا توجد زيارة مُسندة إليك لهذا الطلب.',
  TECHNICIAN_VISIT_NOT_CONFIRMED: 'لم يُؤكَّد إسناد هذه الزيارة بعد، فلا يمكن تسجيل نتيجتها.',
  TECHNICIAN_OUTCOME_ALREADY_RECORDED: 'سبق تسجيل نتيجة هذه الزيارة ولا يمكن تغييرها.',
  ORIGINAL_TECHNICIAN_PAYMENT_REQUIRED:
    'بيانات دفع أجرة الزيارة غير مكتملة، فلا يمكن تسجيل «تعذّرت». راجع الإدارة.',
  ORIGINAL_CASH_COLLECTION_REQUIRED:
    'تحصيل المبلغ النقدي لهذا الطلب لم يُسجَّل بعد. راجع الإدارة.',
  MOCK_REFUND_CONFIRMATION_FAILED: 'تعذّر تأكيد استرجاع أجرة الزيارة. أعد المحاولة أو راجع الإدارة.',
}

/** Copy for failures that never reach the server, so they have no `error.code`. */
export const TRANSPORT_MESSAGES = {
  network: 'تعذّر الوصول إلى الخادم. تحقّق من الاتصال وحاول مرة أخرى.',
  timeout: 'استغرق الطلب وقتاً طويلاً. تحقّق من الاتصال وحاول مرة أخرى.',
  canceled: 'تم إلغاء الطلب.',
  unknown: 'حدث خطأ غير متوقّع. حاول مرة أخرى.',
} as const

/**
 * Copy for a single invalid field.
 *
 * The server's validation details are English class-validator sentences, which are
 * not translatable here and are not shown. They tell us WHICH field failed; this is
 * what the employee reads about it.
 */
export const FIELD_INVALID_MESSAGE = 'القيمة المُدخلة غير صالحة.'

export function messageForCode(code: string | undefined): string | undefined {
  if (!code) return undefined
  return ERROR_MESSAGES[code as ErrorCode]
}
