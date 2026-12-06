# Kanz-Tools — Flow تطبيق الموظف (Employee App)

**الإصدار:** 1.0 — 29 نوفمبر 2026
**المصادر المعتمدة:** `Kanz-Tools-Frontend-Swagger-v1.1.yaml` · `Project-Flow.md` (v1.0) · `User-Stories.md` (v1.1)
**النطاق:** تطبيق الموظف فقط (مستودع `kanz-tools-employee`).

> **هذا الملف يحل محل نموذج "الطلبات بحالات pending/sended/recived"** الموجود في `docs/EMPLOYER-FRONTEND-ARCHITECTURE.md` وملفات `EMP-*`. ذلك النموذج كان مبنياً على صورة تخطيط قبل وصول الـ Swagger. الموظف في الـ API الفعلي يعمل على **مهام توصيل (Delivery Tasks)** وليس على طلبات.

## كيف تقرأ هذا الملف

| الرمز | المعنى |
|---|---|
| ✅ | مذكور صراحة في الـ Swagger. يُبنى عليه مباشرة. |
| 📘 | مذكور في Project-Flow أو User-Stories وليس في الـ Swagger. |
| ⚠️ | **فجوة**: الـ Swagger لا يغطيها. لا يُكتب كود لها قبل جواب الباكند (القسم 11). |
| 💡 | اقتراح تصميم من طرفنا، وليس قراراً مثبتاً. |

القاعدة بقيت كما هي: **لا يُخترع endpoint ولا حقل ولا قيمة.** كل ما هو ⚠️ يُكتب في الكود كـ `TBD — API contract not available yet.`

---

## 1. من هو الموظف وماذا يفعل

📘 الموظف هو موظف التوصيل في شركة Kanz-Tools. **كل الأدوات تمر عبر الشركة**؛ لا يوجد تسليم مباشر من Provider إلى Client. الموظف ينفذ الرحلات الأربع ويسجل ما نفذه، ولا أحد غيره يسجل التسليم (لا Client Acknowledgement ولا Provider Acknowledgement).

**ما يفعله:**

1. يسجل الدخول برقم الهاتف وكلمة المرور.
2. يرى **المهام المسندة إليه فقط**.
3. ينفذ المهمة فعلياً (يستلم أو يسلّم) ثم يسجل إتمامها في التطبيق.
4. في تسليم العميل مع الدفع النقدي: يؤكد أنه استلم كامل المبلغ.
5. في استلام الإرجاع من العميل: يفحص **كل وحدة** وينشئ Condition Report، ثم يسجل قرار التأمين (استرداد أو احتجاز).
6. في الإرجاع إلى Provider: يسجل أنه سلّمه الأدوات ومستحقاته المعتمدة.

**ما لا يفعله:** لا ينشئ طلبات، ولا يسعّر، ولا يعيّن المهام (هذا Admin)، ولا يعتمد المستحقات (Admin)، ولا يرى مهام موظف آخر، ولا يغيّر نتيجة الفحص الثانوي للشركة.

---

## 2. المفاهيم الأساسية

### 2.1 المهمة (Delivery Task) ✅

الكيان الذي يعمل عليه الموظف. حقوله في الـ Swagger هي **فقط**:

| الحقل | النوع | ملاحظة |
|---|---|---|
| `id` | uuid | |
| `orderId` | uuid | |
| `orderItemId` | uuid | المهمة مرتبطة بوحدة فعلية واحدة |
| `taskType` | enum | القيم في 2.2 |
| `status` | enum | القيم في 2.3 |
| `employeeId` | uuid \| null | |
| `scheduledAt` | date-time \| null | موعد المهمة |
| `completedAt` | date-time \| null | |
| `notes` | string \| null | |

⚠️ **لا يوجد في المهمة**: عنوان، موقع، اسم العميل أو Provider، هاتف، اسم الأداة، طريقة الدفع، مبلغ التحصيل. انظر الفجوة G1.

### 2.2 أنواع المهام (`taskType`) ✅

| القيمة | الاتجاه | الترتيب |
|---|---|---|
| `PICKUP_FROM_PROVIDER` | Provider ← الشركة | 1 |
| `DELIVERY_TO_CLIENT` | الشركة ← العميل | 2 |
| `RETURN_PICKUP` | العميل ← الشركة | 3 |
| `RETURN_TO_PROVIDER` | الشركة ← Provider | 4 |

✅ تُنجز بهذا الترتيب بالضبط. السيرفر يفرضه.

### 2.3 حالات المهمة (`status`) ✅

`PENDING` · `ASSIGNED` · `IN_PROGRESS` · `COMPLETED` · `CANCELLED`

⚠️ الانتقالات المسموحة بين هذه الحالات غير موثقة (G5).

### 2.4 أربع حالات منفصلة 📘

حالة **الطلب** (Order) عالية المستوى ولا يعرضها تطبيق الموظف، وحالة **الدفع** والتأمين والمهمة والـ Payout كلها كيانات منفصلة. الموظف لا يستنتج واحدة من الأخرى. تحديث حالة الطلب يحدث في السيرفر عند إتمام المهام.

### 2.5 المال ✅

- العملة **SYP** فقط.
- المبالغ `Money` نصوص عشرية، نمطها `^[0-9]+(\.[0-9]{1,2})?$`، مثل `"50000.00"`.
- **لا `parseFloat` ولا `Number` على المبالغ.** تُعرض كما وصلت أو تُنسّق بدون حساب. أي حساب يجري في السيرفر.

### 2.6 ما هو "Employee" في النظام ✅

الموظف هو `User` له `roles` تتضمن `EMPLOYEE`، ويُنشأ حسابه من Admin (`POST /admin/employees`). له `employeeType`: `DELIVERY` أو `ADMINISTRATION`. ⚠️ `employeeType` لا يرجع في `User` عند الدخول (G7).

---

## 3. الـ Flow الكامل

```
                         ┌──────────────────────┐
                         │   Login (هاتف+كلمة)  │  POST /auth/login
                         └──────────┬───────────┘
                                    │ AuthSession {user, accessToken, refreshToken}
                                    │ تحقق: roles تتضمن EMPLOYEE؟ وإلا خروج + رسالة
                                    ▼
                         ┌──────────────────────┐
                         │   قائمة المهام       │  GET /delivery/tasks
                         │  (فلتر: status/type) │  cursor pagination
                         └──────────┬───────────┘
                                    │ ضغط على مهمة
                                    ▼
                         ┌──────────────────────┐
                         │   تفاصيل المهمة      │  GET /delivery/tasks/{taskId}
                         └──────────┬───────────┘
                                    │ حسب taskType
        ┌───────────────┬───────────┴───────────┬──────────────────┐
        ▼               ▼                       ▼                  ▼
  PICKUP_FROM_     DELIVERY_TO_            RETURN_PICKUP      RETURN_TO_
  PROVIDER         CLIENT                                     PROVIDER
        │               │                       │                  │
  PATCH task      (CASH؟ تأكيد            لكل وحدة:           POST payout-
  COMPLETED       استلام المبلغ)          1) POST condition-   confirmations
                  PATCH task               reports            ثم PATCH task
                  COMPLETED               2) POST insurance/   COMPLETED
                                           settle
                                          ثم PATCH task
                                          COMPLETED

  بعد كل إتمام: إعادة جلب المهمة والقائمة (لا تحديث متفائل)
  أي 401 → refresh-token مرة واحدة، وإن فشل → خروج إلى Login
  Profile / Logout متاحان من الـ shell في أي وقت
```

---

## 4. التسجيل والجلسة

### 4.1 تسجيل الدخول ✅

**الحقول:** `phone` (8–30 حرفاً، مثل `+963912345678`) و `password` (حتى 72). لا توجد حقول أخرى (`additionalProperties: false`).

**الرد:** `AuthSession` = `{ user, accessToken, refreshToken, tokenType: "Bearer", expiresIn }`.

**أخطاء الـ login:**

| الحالة | `error.code` | السلوك في الواجهة |
|---|---|---|
| 401 | `INVALID_CREDENTIALS` | رسالة داخل الفورم "رقم الهاتف أو كلمة المرور غير صحيحة". لا يُعدّ انتهاء جلسة. |
| 403 | `PHONE_NOT_VERIFIED` | رسالة مخصصة: الحساب غير موثق، راجع الإدارة |
| 403 | `ACCOUNT_DISABLED` | رسالة: الحساب معطّل، راجع الإدارة |
| 422 | `VALIDATION_ERROR` | ربط `details[].field` بحقول الفورم |
| 429 | `TOO_MANY_REQUESTS` | رسالة انتظار + تعطيل الزر مدة `Retry-After` |

💡 **بعد النجاح:** تحقق من أن `user.roles` تتضمن `EMPLOYEE`. إن لم تتضمنها (مثلاً حساب Client سجّل دخوله بالخطأ) فلا تُدخله؛ امسح الجلسة وأظهر "هذا الحساب ليس حساب موظف". الـ Swagger لا يذكر أن `/auth/login` يقيّد الدخول بدور معيّن، ويتركه عاماً لكل المستخدمين. لذلك يُنفَّذ هذا الفحص في الواجهة، وتبقى الـ endpoints نفسها محمية بـ `x-roles`.

### 4.2 الجلسة وتجديد الـ Token ✅

- `accessToken` قصير العمر يُرسل `Authorization: Bearer <token>`. مدته في `expiresIn` (بالثواني).
- التجديد: `POST /auth/refresh-token` بجسم `{ refreshToken }`. **لا يحتاج Bearer.**
- **Rotation:** عند النجاح يبطل الـ refresh token القديم ويرجع زوج جديد. **استبدل الاثنين معاً** في الـ store.
- ⚠️🔒 `TOKEN_REUSED` يعني أن refresh token مُدوَّر استُخدم ثانية، **فيلغي السيرفر كل جلسات المستخدم**. لذلك:
  - لا ترسل طلبي refresh متوازيين أبداً. الـ interceptor يستخدم **طلب refresh واحد مشترك (single-flight)**، وكل الطلبات الفاشلة بـ 401 تنتظر نتيجته ثم تعيد المحاولة مرة واحدة.
  - احفظ الزوج الجديد قبل أي محاولة أخرى.
- أخطاء الـ refresh: `TOKEN_INVALID` / `TOKEN_EXPIRED` / `TOKEN_REUSED` (كلها 401) → امسح الجلسة، امسح كاش React Query، أظهر تحذيراً واحداً، وانتقل إلى `/login` مع `redirect`.
- الـ 401 على `/auth/login` و`/auth/refresh-token` **مستثنى** من معالج انتهاء الجلسة.

### 4.3 تسجيل الخروج ✅

`POST /auth/logout` مع Bearer وجسم `{ refreshToken }` (هذا الـ refresh الخاص بالجلسة الحالية). يُبطل الـ refresh token. بعدها مباشرة: مسح الـ store ومسح الكاش والانتقال إلى `/login`، **حتى لو فشل الطلب** (شبكة ضعيفة)، لأن المستخدم يريد الخروج.

### 4.4 استعادة كلمة المرور (اختيارية) ✅ + ⚠️

الـ endpoints عامة وليست محصورة بالـ Client:

`POST /auth/forgot-password` ← `POST /auth/forgot-password/verify-otp` ← `POST /auth/reset-password`، ومعها `POST /auth/resend-otp` (`purpose: PASSWORD_RESET`).

⚠️ لا يُعرف هل تريد الشركة أن يستخدمها الموظفون (G11). **ليست ضمن الـ MVP حتى يُحسم.** التسجيل `/auth/register` و`/auth/verify-otp` لا علاقة لهما بالموظف إطلاقاً (حسابه ينشئه Admin).

---

## 5. قائمة المهام

**الشاشة:** `/tasks` (الصفحة الرئيسية بعد الدخول). 💡 اسم المسار اقتراح.

**الـ endpoint:** `GET /delivery/tasks` ✅

| Query | النوع | |
|---|---|---|
| `status` | `DeliveryTaskStatus` | فلتر اختياري |
| `taskType` | `DeliveryTaskType` | فلتر اختياري |
| `cursor` | string (≤512) | قيمة معتمة من `meta.nextCursor` |
| `limit` | 1–100، الافتراضي 20 | |

**الرد:** `{ data: DeliveryTask[], meta: { nextCursor: string|null, hasMore: boolean } }`.

**السلوك:**
- ✅ **Cursor pagination وليس page.** استخدم `useInfiniteQuery` وزر "تحميل المزيد" (أفضل من التمرير اللانهائي على اتصال ضعيف). الـ `cursor` يُعامل كنص معتم ولا يُفسَّر.
- الفلاتر (`status`, `taskType`) تُحفظ في **الـ URL**.
- ✅ التصفية على المهام المسندة للموظف تتم في السيرفر. الواجهة لا تفلتر مهام موظفين آخرين.
- الحالات الأربع: skeleton على شكل الكروت، فارغ ("لا توجد مهام مسندة إليك"), خطأ مع إعادة المحاولة (5xx والشبكة فقط)، والقائمة.

**كرت المهمة يعرض ما هو متاح فعلاً:** نوع المهمة، الحالة، `scheduledAt`. ⚠️ العنوان واسم الطرف الآخر غير موجودين في الـ API حالياً (G1). User Story US-51 تتطلب عرض العنوان، فهذا نقص يجب أن يُحل قبل الـ MVP.

**أخطاء:** 401 (معالج الجلسة)، 403 `FORBIDDEN` (حالة "لا صلاحية" بدون تسجيل خروج)، 422 (فلتر غير صالح)، 429، 500.

---

## 6. تفاصيل المهمة

**الشاشة:** `/tasks/:taskId`
**الـ endpoint:** `GET /delivery/tasks/{taskId}` ✅ (يرجع `DeliveryTask`).

الصفحة هي حاوية واحدة تعرض **محتوى مختلفاً حسب `taskType`** (القسم 7). تعرض دائماً: النوع، الحالة، الموعد، الملاحظات، وزر الإجراء المناسب.

**أخطاء خاصة:**
- 404 `NOT_FOUND`: "المهمة غير موجودة" مع رابط للقائمة.
- 403 `FORBIDDEN`: "هذه المهمة غير مسندة إليك". **لا يُسجَّل خروج.**

---

## 7. تنفيذ كل نوع مهمة

الأداة المشتركة: **`PATCH /delivery/tasks/{taskId}`** ✅. الحقول المسموحة (لا غيرها):

| الحقل | النوع | |
|---|---|---|
| `status` | `DeliveryTaskStatus` | |
| `scheduledAt` | date-time | |
| `completedAt` | date-time | |
| `notes` | string ≤ 1000 | ملاحظات تشغيلية فقط. **ممنوع** استخدامها بديلاً عن `cashPaymentReceived` أو عن endpoint تسوية التأمين. |
| `cashPaymentReceived` | boolean | لـ `DELIVERY_TO_CLIENT` في طلبات CASH فقط |

**أخطاء PATCH:** 400 `BAD_REQUEST`، 401، 403، 404، **409 `CONFLICT` / `INVALID_STATE_TRANSITION`** (الإجراء غير مسموح في الحالة الحالية، أو تغيّرت الحالة)، 422 `VALIDATION_ERROR`، 429، 500.

> 💡 لا يوجد `Idempotency-Key` على هذا الـ PATCH. احمِ نفسك بتعطيل الزر أثناء الإرسال، وعند الفشل بسبب الشبكة **أعد جلب المهمة أولاً** قبل السماح بإعادة المحاولة، لتعرف إن كانت قد اكتملت فعلاً.

### 7.1 `PICKUP_FROM_PROVIDER` — استلام من Provider

📘 يستلم الأدوات من Provider وينقلها إلى الشركة. **لا Condition Report ولا تأكيد من Provider.**

1. يفتح المهمة (يرى الموعد والملاحظات).
2. ⚠️ ينتقل إلى `IN_PROGRESS` إن كان هذا مسموحاً (G5).
3. بعد الاستلام الفعلي: `PATCH` بـ `status: COMPLETED` (+ `completedAt` و`notes` اختيارياً).
4. إعادة جلب المهمة والقائمة.

### 7.2 `DELIVERY_TO_CLIENT` — تسليم للعميل

📘 العميل يفحص الأدوات بنفسه ويوافق. **لا Condition Report ولا Acknowledgement من العميل.**

- **دفع ONLINE_MOCK (مدفوع مسبقاً):** `PATCH` بـ `COMPLETED` فقط.
- **دفع CASH:**
  1. يستلم المبلغ فعلياً من العميل (كامل مبلغ الـ Checkout).
  2. يؤكد في الواجهة بنافذة تأكيد صريحة: "هل استلمت المبلغ كاملاً؟".
  3. `PATCH` بـ `status: COMPLETED` و `cashPaymentReceived: true`.
  4. الـ Payment يبقى `PENDING` حتى هذا التأكيد، ثم يصبح `PAID` في السيرفر.
  - إن لم يستلم المبلغ: **لا** يُكمل المهمة كمدفوعة (`cashPaymentReceived: false` معناها لا تُكمل). 📘 يُصعَّد الأمر إلى Admin.
- ⚠️ المهمة لا تذكر طريقة الدفع ولا المبلغ (G1). بدونهما لا تستطيع الواجهة أن تعرف أي مسار تعرض ولا كم يحصّل الموظف.

### 7.3 `RETURN_PICKUP` — استلام الإرجاع من العميل (أهم مهمة وأعقدها)

📘 هنا فقط يُجرى الفحص الأولي، وهو **القرار النهائي** للتأمين. لا يعيد الفحص الثانوي في الشركة فتحه.

**لكل وحدة مستلمة، بالترتيب:**

**الخطوة 1 — إنشاء Condition Report:** `POST /condition-reports` ✅

```json
{
  "orderItemId": "<uuid>",
  "stage": "RETURN_PICKUP_FROM_CLIENT",
  "conditionGrade": "GOOD",
  "insuranceDecision": "GOOD",
  "notes": "اختياري، حتى 1000 حرف",
  "mediaIds": ["<uuid>", "..."]
}
```

| الحقل | |
|---|---|
| `orderItemId`, `stage`, `conditionGrade`, `insuranceDecision` | **مطلوبة** |
| `stage` | القيمة الوحيدة المسموحة `RETURN_PICKUP_FROM_CLIENT` |
| `conditionGrade` | `EXCELLENT` / `GOOD` / `FAIR` / `DAMAGED` — **وصفي فقط** |
| `insuranceDecision` | `GOOD` أو `NOT_GOOD` — **هو الذي يقرر التأمين** |
| `notes` | اختياري ≤ 1000 |
| `mediaIds` | اختياري، حتى 20، بدون تكرار |

- 🔒 **لا تستنتج `insuranceDecision` من `conditionGrade` ولا تعبّئه تلقائياً.** حقلان منفصلان والموظف يختار كلاً منهما صراحةً (مثلاً قد تكون الحالة `FAIR` والقرار `GOOD`).
- ✅ السيرفر يسجل `inspectorId` من الـ token. لا ترسله.
- ✅ تقرير **واحد** لكل وحدة. الرد 201 `ConditionReport` فيه `id`، **احتفظ به** (هو `conditionReportId` للخطوة 2).
- ⚠️ الصور: `mediaIds` تفترض رفعاً سابقاً، ولا يوجد endpoint للرفع في الـ Swagger (G2). الحقل اختياري، فالتقرير ممكن بدون صور.

**الخطوة 2 — تسوية التأمين:** `POST /orders/{orderId}/items/{orderItemId}/insurance/settle` ✅

الـ Header **إلزامي**: `Idempotency-Key` (نص من 16 إلى 128 حرفاً).

```json
{ "conditionReportId": "<uuid من الخطوة 1>", "refundMethod": "CASH" }
```

| قرار التقرير | `refundMethod` | النتيجة |
|---|---|---|
| `GOOD` | **إلزامي**: `CASH` أو `ONLINE_MOCK` (الذي يخبره به العميل شفهياً) | استرداد كامل تأمين الوحدة فوراً |
| `NOT_GOOD` | **يجب حذفه** | احتجاز التأمين، لا استرداد |

- `CASH`: الموظف يسلّم النقد **من أموال الشركة** (ليس من ماله الشخصي)، وهذا يُذكَّر به في الواجهة.
- `ONLINE_MOCK`: محاكاة فقط.
- **الواجهة:** إن اختار الموظف `NOT_GOOD` فلا تعرض حقل طريقة الاسترداد أصلاً.
- الرد 200 `InsuranceTransaction`: `{ id, orderItemId, amount, status, transactionType: CHECKOUT_PAYMENT|REFUND|RETAIN, occurredAt }`. اعرض النتيجة (استرجاع/احتجاز + المبلغ) للموظف.
- أخطاء: 400، 401، 403، 404، **409** (`IDEMPOTENCY_KEY_REUSED` أو تسوية سابقة)، 422، 429، 500.

**الخطوة 3 — إتمام المهمة:** بعد أن تُسوّى **كل** الوحدات: `PATCH /delivery/tasks/{taskId}` بـ `COMPLETED`. ✅ قاعدة الـ Swagger لهذا الـ PATCH: يجب إنشاء تقرير لكل وحدة وتسجيل نتيجة تأمينها قبل إتمام المهمة. ⚠️ لا يُذكر كيف يرفض السيرفر المخالفة ولا برمز أي خطأ (G9)، فلا تفترض أنه سيرفض، وامنع الإتمام من الواجهة حتى تكتمل كل الوحدات.

> 💡 **تصميم الشاشة:** قائمة الوحدات داخل المهمة مع مؤشر "تم/لم يتم" لكل وحدة (stepper). ⚠️ لكن القائمة نفسها غير متاحة من الـ API (G1, G6). المهمة ترتبط بـ `orderItemId` واحد، فالأرجح أن لكل وحدة مهمتها الخاصة.

**قراءة تقرير سابق:** `GET /condition-reports/{reportId}` ✅ للموظف المعيّن على الطلب (و Admin). مفيد لمراجعة "لماذا أُعيد التأمين أو احتُجز".

### 7.4 `RETURN_TO_PROVIDER` — إرجاع إلى Provider وصرف المستحقات

📘 الصرف يحدث **بعد** إغلاق الطلب واعتماد Admin للمستحقات. الموظف يسلّم الأدوات والمبلغ ويسجّل أن Provider استلم الاثنين.

**الـ endpoint:** `POST /delivery/tasks/{taskId}/payout-confirmations` ✅ — الـ Header `Idempotency-Key` **إلزامي**.

```json
{
  "payoutId": "<uuid>",
  "method": "BANK_TRANSFER",
  "amount": "42500.00",
  "providerReceived": true,
  "transferReference": "TRX-123456",
  "proofMediaId": "<uuid اختياري>",
  "notes": "اختياري"
}
```

| الحقل | |
|---|---|
| `payoutId`, `method`, `amount`, `providerReceived` | **مطلوبة** |
| `method` | `CASH` أو `BANK_TRANSFER` |
| `amount` | يجب أن يطابق مبلغ Admin المعتمد **تماماً** |
| `providerReceived` | القيمة الوحيدة المقبولة `true` (تأكيد أن Provider استلم الأدوات والمبلغ كاملين) |
| `transferReference` | **إلزامي** عند `BANK_TRANSFER` (والتحويل مكتمل ومتحقق منه) |
| `proofMediaId`, `notes` | اختياريان (`notes` ≤ 1000) |

- `CASH`: من أموال الشركة، ليس من مال الموظف الشخصي.
- النتيجة: 200 `Payout` بحالة `PAID` بعد نجاح كل الفحوصات؛ السيرفر يسجل الموظف والوقت.
- أخطاء: 401، 403، 404، **409**، 422، 429، 500.
- ⚠️ **كيف يعرف الموظف `payoutId` والمبلغ والطريقة؟** المهمة لا تحملها ولا يوجد endpoint يعرضها (G3). هذا يمنع بناء هذه الشاشة حالياً.
- ⚠️ الترتيب بين تأكيد الصرف و`PATCH ... COMPLETED` غير مذكور (G8). 💡 الافتراض المنطقي: تأكيد الصرف أولاً ثم إتمام المهمة.

---

## 8. الشاشات المطلوبة (لفريق UI/UX)

| # | الشاشة | المحتوى | Endpoints |
|---|---|---|---|
| 1 | **Login** | phone + password، حالات الخطأ | `POST /auth/login` |
| 2 | **قائمة المهام** | كروت + فلتر الحالة/النوع + تحميل المزيد + skeleton/فارغ/خطأ | `GET /delivery/tasks` |
| 3 | **تفاصيل مهمة (Pickup/Return-to-provider)** | بيانات المهمة + زر "إتمام" | `GET`/`PATCH task` |
| 4 | **تفاصيل مهمة تسليم للعميل** | نفس السابق + سؤال تأكيد استلام النقد (CASH) | `GET`/`PATCH task` |
| 5 | **تفتيش الإرجاع (RETURN_PICKUP)** | قائمة وحدات + نموذج Condition Report + اختيار قرار التأمين + طريقة الاسترداد + رفع صور + نتيجة التسوية | `POST condition-reports`, `POST insurance/settle`, `PATCH task` |
| 6 | **تأكيد صرف مستحقات Provider** | مبلغ + طريقة + مرجع التحويل + إثبات + تأكيد "Provider استلم" | `POST payout-confirmations` |
| 7 | **نوافذ التأكيد** | تأكيد إتمام مهمة / تأكيد استلام النقد / تأكيد صرف | — |
| 8 | **الـ shell** | شريط علوي + تنقل سفلي (موبايل) / sidebar (ديسكتوب)، تسجيل الخروج | `POST /auth/logout` |
| 9 | **Profile (قراءة فقط)** | الاسم والهاتف من جلسة الدخول | ⚠️ لا endpoint (G4) |
| 10 | **حالات عامة** | لا صلاحية (403)، غير موجود (404)، جلسة منتهية، خطأ شبكة، 404 للمسار | — |

💡 الأهم تصميمياً: شاشة 5 هي الأعقد وتستحق تصميماً خاصاً على الموبايل (موظف واقف أمام العميل، بيد واحدة). مستهدفات اللمس الكبيرة وتأكيد قبل أي إجراء مالي.

---

## 9. جدول الـ Endpoints الخاصة بالموظف

### أ) يستخدمها الموظف في الـ MVP ✅

| # | Method | المسار | الغرض | Header خاص |
|---|---|---|---|---|
| 1 | POST | `/auth/login` | تسجيل الدخول | — |
| 2 | POST | `/auth/refresh-token` | تدوير الـ tokens | — (بدون Bearer) |
| 3 | POST | `/auth/logout` | إنهاء الجلسة | Bearer |
| 4 | GET | `/delivery/tasks` | قائمة مهامي | Bearer |
| 5 | GET | `/delivery/tasks/{taskId}` | تفاصيل مهمة | Bearer |
| 6 | PATCH | `/delivery/tasks/{taskId}` | تحديث الحالة / إتمام / تأكيد النقد | Bearer |
| 7 | POST | `/condition-reports` | تقرير فحص لوحدة واحدة | Bearer |
| 8 | GET | `/condition-reports/{reportId}` | قراءة تقرير | Bearer |
| 9 | POST | `/orders/{orderId}/items/{orderItemId}/insurance/settle` | استرداد/احتجاز تأمين وحدة | Bearer + **`Idempotency-Key`** |
| 10 | POST | `/delivery/tasks/{taskId}/payout-confirmations` | تأكيد صرف مستحقات Provider | Bearer + **`Idempotency-Key`** |

### ب) متاحة لكن خارج الـ MVP حتى يُحسم القرار

| Method | المسار | ملاحظة |
|---|---|---|
| POST | `/auth/forgot-password` ، `/auth/forgot-password/verify-otp` ، `/auth/reset-password` ، `/auth/resend-otp` | استعادة كلمة المرور (G11) |

### ج) ليست للموظف (لا تُنفَّذ هنا)

كل ما تحت `/admin/*` (ومنه إنشاء الموظفين وإسناد المهام)، و`/account/*` و`/cart` و`/checkout` و`/orders` (ما عدا مسار `insurance/settle` أعلاه) و`/payments` و`/notifications` و`/provider/*` و`/catalog/*` و`/packages` و`/technician-reservations`، فجميعها للـ Client/Provider/Admin. `/account/me` و`/notifications` مقيدة بدور `CLIENT` بالذات.

---

## 10. الأخطاء والـ Idempotency

### 10.1 شكل الخطأ الموحد ✅

```json
{ "error": { "code": "...", "message": "...", "details": [{ "field": "...", "message": "..." }], "context": {}, "requestId": "<uuid>" } }
```

- **اعتمد على `error.code` وليس على نص `message`.** الـ `requestId` يساوي الـ header `X-Request-Id` ويُعرض للمستخدم في أخطاء 5xx ليُبلَّغ به.
- `details` تأتي في أخطاء التحقق فقط وتُربط بالحقول عبر `setError`.
- الأخطاء كلها تمر عبر `shared/api/errors.ts`. المكوّنات لا تفحص `AxiosError`.

### 10.2 سلوك الواجهة لكل حالة

| الحالة | الرموز | السلوك |
|---|---|---|
| 400 | `BAD_REQUEST` | خطأ برمجي غالباً: رسالة عامة وسجّل `requestId` |
| 401 | `UNAUTHORIZED` | محاولة refresh واحدة، ثم خروج مع تحذير واحد |
| 401 (login) | `INVALID_CREDENTIALS` | رسالة داخل الفورم |
| 401 (refresh) | `TOKEN_*` | خروج |
| 403 | `FORBIDDEN` | حالة "لا صلاحية". **بدون تسجيل خروج** |
| 403 (login) | `PHONE_NOT_VERIFIED`, `ACCOUNT_DISABLED` | رسائل مخصصة |
| 404 | `NOT_FOUND` | حالة "غير موجود" مع رابط رجوع |
| 409 | `CONFLICT`, `INVALID_STATE_TRANSITION`, `IDEMPOTENCY_KEY_REUSED` | أعد جلب المورد واعرض رسالة السيرفر. **لا إعادة محاولة تلقائية** |
| 422 | `VALIDATION_ERROR` | ربط الحقول؛ وقد يكون خرق قاعدة عمل (مثل إتمام خارج الترتيب) فتُعرض رسالته |
| 429 | `TOO_MANY_REQUESTS` | احترم `Retry-After` |
| 5xx | `INTERNAL_ERROR` | رسالة + إعادة محاولة + `requestId` |
| شبكة | — | "تعذّر الوصول للخادم" + إعادة محاولة (الأكثر احتمالاً للموظف الميداني) |

**لا إعادة محاولة تلقائية لأي 4xx.** React Query يعيد فقط عند 5xx والشبكة وبحد أدنى.

### 10.3 قواعد الـ Idempotency (المهمة للمال) ✅

الـ endpoint رقم 9 و10 يحتاجان `Idempotency-Key`:

- **ولّد مفتاحاً جديداً (UUID) لكل محاولة منطقية** (وحدة واحدة، دفعة واحدة)، وليس لكل نقرة.
- **أعد استخدام نفس المفتاح** عند إعادة محاولة نفس الطلب بعد فشل شبكة. نفس المفتاح + نفس الـ payload يرجع النتيجة الأصلية، فلا يتكرر الاسترداد أو الصرف.
- نفس المفتاح مع payload مختلف ← 409 `IDEMPOTENCY_KEY_REUSED`. لذلك احتفظ بالمفتاح مع الـ payload في حالة المكوّن حتى ينجح الطلب أو يُلغى النموذج.
- 🔒 **لا optimistic update** لأي إجراء من هذه الإجراءات. السيرفر هو من يحسم، ثم نعيد الجلب (invalidate) بعد النجاح.

---

## 11. الفجوات: أسئلة للباكند (مرتبة بالأولوية)

> **هذه هي المسار الحرج.** كل بند أدناه يمنع جزءاً من الواجهة.

| # | السؤال | يمنع | الأولوية |
|---|---|---|---|
| **G1** | **المهمة لا تحمل أي معلومة ميدانية.** أين: العنوان/الموقع، اسم العميل/Provider وهاتفه، اسم الأداة، **طريقة الدفع (CASH/ONLINE_MOCK) ومبلغ التحصيل**، نافذة الموعد؟ US-51 تقول إنها تظهر. `GET /orders/{orderId}` للـ Client فقط ولا endpoint للموظف. المطلوب: توسيع `DeliveryTask` أو endpoint تفاصيل طلب/وحدة للموظف. | شاشات 2–6 كلها | 🔴 |
| **G2** | **لا يوجد endpoint لرفع الصور** (`mediaIds` في التقرير و`proofMediaId` في الصرف). كيف يُرفع الملف؟ الحدود (الحجم/النوع)؟ | صور الفحص | 🟠 |
| **G3** | **`payoutId` والمبلغ وطريقة الصرف** لمهمة `RETURN_TO_PROVIDER`: من أين يحصل عليها الموظف؟ | شاشة 6 | 🔴 |
| **G4** | **لا endpoint لبروفايل الموظف ولا لإشعاراته.** `/account/me` و`/notifications` لـ `CLIENT` فقط، بينما User Stories (US-59) تقول إن الموظف يُخطَر بالمهام الجديدة. هل سيُضاف؟ (إلى ذلك الحين: الاسم والهاتف من جلسة الدخول، قراءة فقط، بلا إشعارات.) | شاشة 9 + الإشعارات | 🟡 |
| **G5** | **انتقالات حالة المهمة المسموحة**: هل `ASSIGNED → IN_PROGRESS → COMPLETED`؟ هل يجوز القفز إلى `COMPLETED` مباشرة؟ من يضع `CANCELLED` (Admin فقط؟) | زر الإجراء | 🔴 |
| **G6** | **تفصيل المهام:** هل لكل `orderItem` مهمة مستقلة (يبدو ذلك من `DeliveryTaskCreate.orderItemId`)؟ فهل تُجمَّع الواجهة بـ `orderId`؟ وكيف يرى الموظف كل وحدات `RETURN_PICKUP` لطلب واحد؟ | شاشة 5 | 🔴 |
| **G7** | `User` عند الدخول لا يحمل `employeeType` (`DELIVERY` / `ADMINISTRATION`). هل موظف `ADMINISTRATION` يستخدم التطبيق؟ وكيف نميّزه؟ | حماية الدخول | 🟡 |
| **G8** | الترتيب بين `payout-confirmations` و`PATCH task COMPLETED`: هل يكمل الـ confirmation المهمة تلقائياً؟ | شاشة 6 | 🟠 |
| **G9** | رمز/حالة الخطأ عند إتمام `RETURN_PICKUP` وفي الطلب وحدات بلا تقرير أو تسوية، وعند إتمام مهمة خارج الترتيب (409 أم 422؟ وأي `code`؟ هل في `details`/`context` ما يدل على الوحدات الناقصة؟) | رسائل الخطأ | 🟠 |
| **G10** | هل `POST /condition-reports` آمن عند تكرار الإرسال (تقرير مكرر لنفس الوحدة)؟ لا يحمل `Idempotency-Key`. وما الذي يرجع إن وُجد تقرير للوحدة؟ | إعادة المحاولة | 🟠 |
| **G11** | هل يستخدم الموظف استعادة كلمة المرور بالـ OTP؟ وإلا يطلب من Admin؟ | شاشة اختيارية | 🟢 |
| **G12** | الـ **base URL** الحقيقي (الـ Swagger فيه placeholder `api.kanz-tools.example.com`)، وسياسة CORS لنطاق Vercel. | بيئة النشر | 🔴 |
| **G13** | عمر `accessToken` (`expiresIn`) وعمر الـ refresh. وهل يُسمح بجلسات متعددة لنفس الموظف؟ | سياسة التجديد | 🟢 |

**الاستراتيجية لحين الجواب:** نبني ما هو ✅ كاملاً: الدخول والجلسة، وقائمة المهام (بالحقول المتاحة)، وتفاصيل المهمة، وإتمام المهام البسيطة، وتقرير الفحص والتسوية. أما G1/G3 فنبني الشاشة بحدود ما هو موجود ونضع `TBD — API contract not available yet.` مكان ما ينقص. **لا بيانات وهمية ولا mock.**

---

## 12. أثر هذا الـ Flow على المشروع الحالي

| الموجود في المستودع | الوضع | البديل |
|---|---|---|
| `features/orders` (`OrdersPage`, `OrderDetailsPage`, `OrderCard`, حالة pending/sended/recived) | ❌ **لم يعد صالحاً** | `features/tasks` (قائمة + تفاصيل + تنفيذ) |
| `features/profile` (عرض وتعديل الاسم/الهاتف/الصورة) | ⚠️ تعديل جوهري | قراءة فقط من الجلسة حتى يُحسم G4 |
| `features/feedback` (Q7) | ❌ يُحذف من الخطة | الموظف لا يقيّم. التقييم للـ Client فقط (Flow قسم 12) |
| `features/auth` | ✅ يبقى | الحقول: `phone` + `password`؛ tokens بزوج access/refresh مع single-flight refresh |
| Q2, Q3 (حقول الدخول وآلية الـ token) | ✅ **حُسمت** | هذا الملف قسم 4 |
| Q5, Q6 (قيم الحالة والانتقالات) | ✅ جزئياً | قيم المهام معروفة، انتقالاتها G5 |
| Q8 (ترقيم القائمة) | ✅ **حُسمت** | cursor + limit |
| Q10 (شكل الخطأ) | ✅ **حُسمت** | القسم 10.1 |
| Q11 (المال) | ✅ **حُسمت** | نص عشري SYP |
| Q9, Q12 (الموقع، حقول المنتج) | ⚠️ **بقيت وتحولت إلى G1** | |

**ملفات جديدة متوقعة** (للمرجع عند كتابة الـ specs، وتُحسم أسماؤها عند التنفيذ):

```
shared/types/api.ts            Envelope, ErrorEnvelope, CursorMeta, Money, AuthSession, User,
                               DeliveryTask*, ConditionReport*, Insurance*, Payout*
features/auth/                 LoginPage, LoginForm, RequireAuth, PublicOnly, useLogin, useSignOut
shared/api/                    refresh single-flight في الـ interceptor، handleUnauthorized
features/tasks/                TasksPage, TaskDetailsPage, TaskCard, TaskStatusChip,
                               useTasks (infinite), useTask, useCompleteTask,
                               CashConfirmDialog, ReturnInspection (وحدة لكل خطوة),
                               ConditionReportForm, InsuranceSettleStep, PayoutHandoverForm
shared/lib/idempotency.ts      توليد مفتاح UUID
```

**queryKeys (مقترح):** `session.current`, `tasks.list(filters)`, `tasks.detail(taskId)`, `conditionReports.detail(reportId)`. بعد أي PATCH ناجح: `invalidate(['tasks'])`.

**ترتيب البناء المقترح (متوافق مع الـ Bootcamp):**

1. Auth كاملة + الـ interceptor + الـ shell.
2. قائمة المهام + تفاصيل المهمة.
3. إتمام `PICKUP_FROM_PROVIDER` ثم `DELIVERY_TO_CLIENT` (CASH).
4. `RETURN_PICKUP` (التقرير + التسوية) ← **قلب المنتج**.
5. `RETURN_TO_PROVIDER` (إذا حُلّ G3).
6. صقل، إمكانية وصول، اختبارات.

---

## 13. سيناريو العرض (Demo) المقترح

1. فتح `/tasks` وأنت غير مسجل ← تحويل إلى `/login?redirect=/tasks`.
2. بيانات خاطئة ← رسالة داخل الفورم بدون تحويل.
3. دخول صحيح ← قائمة المهام (skeleton ثم الكروت).
4. فلتر بالنوع أو الحالة ← يظهر في الـ URL.
5. فتح مهمة `PICKUP_FROM_PROVIDER` ← إتمامها ← تتحدث الحالة في التفاصيل والقائمة.
6. مهمة `DELIVERY_TO_CLIENT` بدفع CASH ← نافذة تأكيد استلام المبلغ ← إتمام.
7. مهمة `RETURN_PICKUP`: وحدة بقرار `GOOD` + `CASH` ← استرداد. وحدة بقرار `NOT_GOOD` ← احتجاز بدون طريقة استرداد. ثم إتمام المهمة.
8. محاولة ضغط مزدوج ← الزر معطّل ولا يُرسَل طلبان.
9. فصل الشبكة أثناء التسوية ← رسالة واضحة، وعند الإعادة نفس `Idempotency-Key` فلا يتكرر الاسترداد.
10. انتهاء الجلسة (حذف الـ token) ← تحذير واحد ← Login.
11. تسجيل الخروج ← مسح الجلسة والكاش.
12. عرض على 390 / 768 / 1024 / 1440 وبالكيبورد فقط.

---

## 14. القواعد الثابتة (تذكير)

- 🔒 الموظف **لا يرى إلا مهامه**؛ والسيرفر هو من يفرض ذلك. الواجهة لا تفلتر صلاحيات.
- 🔒 **لا optimistic updates** على أي إجراء (إتمام مهمة، تأكيد نقد، استرداد، صرف).
- 🔒 `insuranceDecision` يُختار صراحةً من الموظف ولا يُشتق من `conditionGrade`.
- 🔒 لا `notes` بدل الحقول المنظمة (`cashPaymentReceived`, `refundMethod`, `conditionReportId`).
- 🔒 النقد المدفوع للعميل (استرداد) أو لـ Provider (مستحقات) **من أموال الشركة** وليس من مال الموظف.
- 🔒 لا تُطبع tokens ولا بيانات حساسة في الـ console، ولا تُوضع في URL.
- 🔒 لا يُنشأ أي endpoint أو حقل أو قيمة غير مذكورة في الـ Swagger. ما ينقص ← `TBD` + سؤال للباكند.
- أي تغيير لاحق في القرارات التجارية يُعدَّل أولاً في User Stories ثم Swagger ثم هذا الملف ثم الكود.
