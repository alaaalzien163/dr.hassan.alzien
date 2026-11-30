# خريطة قاعدة البيانات

> **الحالة:** جداول المرحلة 2 (`clinic_settings` و`clinic_working_hours` وحِزمة
> `clinic-assets`) معتمدة ويعتمد عليها كود الإعدادات. مخطط لوحة التحكم في
> المرحلة 3 (`patients` و`appointments` و`invoices` وعرض `invoice_balances`
> ودالة `get_dashboard_summary`) تم فحصه واعتماده للقراءة فقط. مخطط المواعيد في
> المرحلة 5 (`appointments` و`clinic_working_hours` وRPCs الثلاثة) تم فحصه
> واعتماده للقراءة والكتابة عبر RPC فقط. مخطط الخدمات في المرحلة 6 (`services`)
> معتمد للقراءة والكتابة المباشرة عبر RLS بلا حذف. مخطط الفواتير والمدفوعات في
> المرحلة 7 (`invoices` و`invoice_items` و`payments` و`invoice_balances`
> وRPCs العشر) معتمد للقراءة، والكتابة عبر RPC فقط. ما لم يُعتمد بعد: التقارير
> وسجل النشاط؛ ولا يُبنى لهما أي استعلام أو كتابة قبل اعتمادهما.

## 1. جداول المرحلة 2 المعتمدة

الأعمدة أدناه هي ما يعتمد عليه التطبيق فعلاً. الأنواع في `src/types/database.ts`
تعكس ما يتعامل معه الكود، ويُستبدل الملف بمخرجات
`supabase gen types typescript` عند توفره. أي عمود غير مذكور هنا غير مستخدم.

### `clinic_settings` — صف واحد فقط، `id = true`

| العمود | الاستخدام في التطبيق |
| --- | --- |
| `id` | مفتاح أساسي، القيمة `true` دائماً (Singleton) |
| `clinic_name_ar` / `clinic_name_en` | اسم العيادة بالعربية والإنجليزية |
| `phone` / `email` | بيانات التواصل |
| `address_ar` / `address_en` | العنوانان |
| `country_code` | رمز دولة من حرفين كبيرين (تحقق في التطبيق) |
| `currency_code` | رمز عملة من ثلاثة أحرف كبيرة (تحقق في التطبيق) |
| `time_zone` | منطقة IANA، تُتحقق عبر `Intl` وقت التشغيل |
| `supported_languages` | للقراءة فقط في هذه المرحلة |
| `default_language` | `ar` أو `en` أو `NULL` |
| `logo_path` | مسار الكائن داخل `clinic-assets` فقط، لا رابط عام |
| `tax_enabled` | للقراءة فقط، متوقع `false` |
| `tax_rate` | للقراءة فقط، متوقع `0` |
| `invoice_prefix` | بادئة نصية فقط، بلا منطق ترقيم |
| `created_at` / `updated_at` | طوابع زمنية يديرها النظام |

العمليات المسموحة من التطبيق: `SELECT` و`INSERT` (عند أول تحميل فقط) و`UPDATE`.
لا يوجد `DELETE` لإعدادات العيادة.

### `clinic_working_hours` — فترات متعددة لكل يوم

| العمود | الاستخدام في التطبيق |
| --- | --- |
| `id` | مفتاح أساسي (UUID) |
| `weekday` | `0` = الأحد … `6` = السبت |
| `opens_at` / `closes_at` | وقت فتح وإغلاق الفترة، نفس اليوم فقط |
| `created_at` | طابع زمني يديره النظام |

لا يوجد `is_closed` ولا `updated_at`، ولا فترات تعبر منتصف الليل. العمليات
المسموحة: `SELECT` و`INSERT` و`UPDATE` و`DELETE`. منع التعارض مسؤولية مشغّل
(trigger) في القاعدة، والتطبيق يتحقق من ترتيب الوقت فقط ثم يعرض رسالة `overlap`
محلية إذا رفضت القاعدة الكتابة.

### التخزين

حِزمة خاصة باسم `clinic-assets`، والمسار `clinic/logo/{uuid}.{ext}`. المعاينة
تتم برابط موقّع مؤقت فقط، ولا تُستخدم روابط عامة ولا `getPublicUrl()`.

## 2. مخطط لوحة التحكم المعتمد (المرحلة 3)

تم التحقق من هذا المخطط بقراءة تعريفات القاعدة فقط (بلا كتابة، وبلا تعديل
مخطط أو سياسات). التطبيق يستخدم من هذه الجداول الأعمدة المذكورة هنا فقط.

### الـ enums المتحققة

| النوع | القيم بالترتيب |
| --- | --- |
| `appointment_status` | `scheduled`, `confirmed`, `completed`, `cancelled`, `no_show` |
| `invoice_status` | `draft`, `issued`, `void` |
| `payment_status` | `posted`, `reversed` |

> ملاحظة: `payment_status` هو نوع الدفعة (`posted` / `reversed`) وليس حالة
> سداد الفاتورة. حالة السداد المشتقة تأتي من عرض `invoice_balances` كنص.

### `patients` — قراءة فقط في لوحة التحكم

| العمود | النوع | ملاحظة |
| --- | --- | --- |
| `id` | `uuid` | مفتاح أساسي |
| `full_name` | `text` | يُعرض في القوائم |
| `phone` | `text` | يُقرأ فقط عند الحاجة، ولا يُطبع في السجلات |
| `archived_at` | `timestamptz` | `NULL` = مريض نشط (RPC يعدّ النشطين فقط) |

بقية الأعمدة (`email`, `date_of_birth`, `gender`, `address`, `notes`,
`photo_path`, `created_at`, `updated_at`) موجودة لكنها غير مستخدمة في المرحلة 3.

### `appointments`

| العمود | النوع | الاستخدام |
| --- | --- | --- |
| `id` | `uuid` | مفتاح أساسي |
| `patient_id` | `uuid` | ربط المريض (بلا `JOIN` مضمّن؛ يُقرأ في استعلام منفصل) |
| `start_at` / `end_at` | `timestamptz` | حدود اليوم والترتيب والعرض |
| `status` | `appointment_status` | فلترة «اليوم» و«القادمة» |
| `reason` | `text` | سبب الموعد (اختياري) |

`cancelled` يُستبعد من عدّ اليوم، و«القادمة» تقبل `scheduled` و`confirmed` فقط
ومستقبلاً فقط.

### `invoices`

> التفاصيل الكاملة (19 عموداً والقيود والفهارس) في §5.

| العمود | النوع | الاستخدام |
| --- | --- | --- |
| `id` | `uuid` | مفتاح أساسي |
| `invoice_number` | `text` | رقم الفاتورة (اختياري) |
| `patient_id` | `uuid` | ربط المريض |
| `status` | `invoice_status` | ثلاث حالات متحققة: `draft` / `issued` / `void` |
| `issue_date` | `date` | تاريخ الإصدار (تاريخ تقويمي، بلا تحويل منطقة زمنية) |
| `currency_code` | `char(3)` | عملة الفاتورة إن وُجدت |
| `total_amount` | `numeric(12,2)` | المجموع المخزَّن، لا يُحسب في الواجهة |

### `invoice_balances` — عرض، `security_invoker=true`

تم التحقق من `reloptions = security_invoker=true` فعلياً، لذلك يخضع لـ RLS
الجدول الأساسي ولا يتجاوزه. الأعمدة المستخدمة: `id`, `invoice_number`,
`patient_id`, `invoice_status`, `issue_date`, `currency_code`, `total_amount`,
`paid_amount`, `remaining_balance`, `payment_status`.

`payment_status` نص مشتق: `draft`, `void`, `paid`, `overdue`, `partially_paid`,
`unpaid`. `remaining_balance` لا يقل عن صفر، و`paid_amount` يجمع الدفعات
`posted` فقط. لا يُعاد حساب أي مجموع في JavaScript.

### `get_dashboard_summary()`

| البند | القيمة المتحققة |
| --- | --- |
| الوسائط | لا شيء |
| النتيجة | `jsonb` |
| اللغة | `plpgsql`، `SECURITY DEFINER`، `SET search_path TO ''` |
| `EXECUTE` | `postgres` و`authenticated` فقط |
| حماية | `private.is_active_dentist()` وإلا `42501` |
| منطقة زمنية غير صالحة | `22023` |

المفاتيح العشرة المرجعة بالضبط: `today_appointments`,
`completed_appointments_today`, `upcoming_appointments`, `active_patients`,
`revenue_today`, `revenue_this_month`, `outstanding_balance`, `currency_code`,
`time_zone`, `as_of`.

منطق الدالة (ملخص): اليوم والشهر بحدود المنطقة الزمنية للعيادة، الإيراد من
الدفعات `posted` فقط، والمستحقات من الفواتير `issued` بعد خصم المدفوع. لا
تُحسب أي مجاميع مالية في التطبيق؛ التطبيق ينسّق الأرقام فقط.

### RLS المتحقق

| الجدول | السياسة | الدور |
| --- | --- | --- |
| `patients` | `patients_dentist_all` | `authenticated` |
| `appointments` | `appointments_dentist_all` | `authenticated` |
| `invoices` | `invoices_dentist_all` | `authenticated` |

### قيد مهم على الربط

تم التحقق في المرحلة 5 من وجود `appointments_patient_id_fkey`، لكن التطبيق لا
يستخدم ربط PostgREST المضمّن: تُقرأ أسماء المرضى باستعلام ثانٍ محدد بـ
`.in("id", ids)` بدل `select("..., patients(...)")`. يمكن تحويله إلى ربط مضمّن
لاحقاً دون تغيير العقود.

## 3. مخطط المواعيد المعتمد (المرحلة 5)

تم التحقق بقراءة تعريفات القاعدة فقط عبر `docs/sql/05-inspect-appointments.sql`
(بلا كتابة، وبلا تعديل مخطط أو سياسات). كل الكتابات تمر عبر RPCs الثلاثة أدناه؛
لا `INSERT`/`UPDATE`/`DELETE` مباشر على `appointments` من التطبيق.

### `appointments` — الأعمدة

| العمود | النوع | ملاحظة |
| --- | --- | --- |
| `id` | `uuid` | مفتاح أساسي، `gen_random_uuid()` |
| `patient_id` | `uuid` | مفتاح أجنبي إلى `patients(id)` |
| `start_at` / `end_at` | `timestamptz` | لحظات UTC؛ العرض والتحقق بوقت العيادة |
| `status` | `appointment_status` | الافتراضي `scheduled` |
| `reason` | `text` | اختياري، يُخزَّن `NULL` بدل النص الفارغ |
| `notes` | `text` | اختياري، يُخزَّن `NULL` بدل النص الفارغ |
| `cancellation_reason` | `text` | يُضبط عند الإلغاء فقط |
| `created_at` / `updated_at` | `timestamptz` | يديرهما النظام |

### القيود والفهارس والمشغّلات

| البند | التعريف المتحقق |
| --- | --- |
| `appointments_valid_time` | `CHECK (end_at > start_at)` → `23514` |
| `appointments_patient_id_fkey` | `FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE RESTRICT` → `23503` |
| `appointments_no_overlap` | `EXCLUDE USING gist (tstzrange(start_at, end_at, '[)') WITH &&) WHERE (status IN ('scheduled','confirmed'))` → `23P01` |
| `appointments_start_at_idx` | btree على `start_at` |
| `appointments_status_start_at_idx` | btree على `(status, start_at)` |
| `appointments_patient_id_idx` | btree على `patient_id` |
| `set_updated_at` | `BEFORE UPDATE` → `private.set_updated_at()` |
| `audit_row_change` | `AFTER INSERT OR UPDATE OR DELETE` → `private.write_audit_log()` |
| RLS | `appointments_dentist_all`، `ALL` لدور `authenticated`، `USING`/`WITH CHECK` = `private.is_active_dentist()` |

الفاصل الزمني نصف مفتوح `[)`، لذلك المواعيد المتلاصقة مسموحة، والمواعيد
`completed`/`cancelled`/`no_show` لا تحجب أي فترة.

### RPCs المواعيد الثلاثة

كلها `plpgsql`، `SECURITY DEFINER`، `SET search_path TO ''`، `VOLATILE`،
المالك `postgres`، و`EXECUTE` لـ `postgres` و`authenticated` فقط. كلها ترفض
غير الطبيب النشط بـ `42501`.

| الدالة | التوقيع | النتيجة |
| --- | --- | --- |
| `create_appointment` | `(p_patient_id uuid, p_start_at timestamptz, p_end_at timestamptz, p_reason text DEFAULT NULL, p_notes text DEFAULT NULL)` | `uuid` |
| `update_appointment` | `(p_appointment_id uuid, p_patient_id uuid, p_start_at timestamptz, p_end_at timestamptz, p_reason text DEFAULT NULL, p_notes text DEFAULT NULL)` | `uuid` |
| `set_appointment_status` | `(p_appointment_id uuid, p_new_status appointment_status, p_reason text DEFAULT NULL)` | `uuid` |

**سلوك `create_appointment`:** يتحقق من وجود المريض غير المؤرشف (`P0002` إن
غاب)، ثم `private.assert_appointment_within_hours`، ثم يُدرج الموعد بحالة
`scheduled` مع `NULLIF(BTRIM(...), '')` للسبب والملاحظات، ويعيد المعرّف.

**سلوك `update_appointment`:** يقفل الصف (`FOR UPDATE`)، ويطلب وجود الموعد
(`P0002`)، ويرفض أي حالة ليست `scheduled` أو `confirmed` (`55000`)، ويتحقق من
المريض النشط (`P0002`)، ثم يتحقق من ساعات العمل ويحدّث المريض/البداية/النهاية/
السبب/الملاحظات فقط. لا يغيّر الحالة.

**سلوك `set_appointment_status`:** يقفل الصف، ويطلب وجود الموعد (`P0002`).
الحالة نفسها تُعيد المعرّف بلا تغيير. الحالة الحالية يجب أن تكون `scheduled`
أو `confirmed` وإلا `55000`. الهدف يجب أن يكون `confirmed` أو `completed` أو
`cancelled` أو `no_show` وإلا `22023`. يضبط `cancellation_reason` فقط عندما
يكون الهدف `cancelled` (مقصوصاً و`NULL` عند الفراغ)، ويمسحه لبقية الأهداف.

### ترجمة الأخطاء في التطبيق

| SQLSTATE | المعنى | كود المجال |
| --- | --- | --- |
| `42501` | طبيب غير نشط أو غياب `EXECUTE` | `permission` |
| `P0002` | موعد/مريض غير موجود | `not_found` / `not_available` / `patient_not_found` حسب الـ RPC |
| `55000` | الحالة نهائية أو غير قابلة للتعديل | `not_editable` |
| `22023` | انتقال حالة غير مدعوم | `invalid_status_transition` |
| `23P01` | تعارض مع قيد الاستبعاد | `conflict` |
| `23514` | `end_at <= start_at` | `invalid_time_range` |
| `23503` | مفتاح المريض الأجنبي | `patient_not_found` |
| `P0001` | تأكيد بلا رمز صريح | `rules_rejected` |

**حدّ معروف:** جسم `private.assert_appointment_within_hours` وSQLSTATE الخاص به
لم يُفحصا. لذلك التحقق في التطبيق (فترة عمل واحدة + DST) يمنح الرسالة الودّية،
وأي `P0001` من الـ RPC يُترجم إلى `rules_rejected` عام. لم يُتحقق من وجود
`get_available_slots`، ولم تُستخدم.

### `clinic_working_hours` — ما يعتمد عليه التحقق

`weekday` من `0` (الأحد) إلى `6` (السبت)، `opens_at`/`closes_at` من نوع `time`،
`CHECK (closes_at > opens_at)`، ومشغّل `prevent_overlapping_working_hours`
يمنع التراكب. RLS: `working_hours_dentist_all` لدور `authenticated`. الفترات
ليوم واحد فقط، واليوم بلا فترات مغلق.

## 4. مخطط الخدمات المعتمد (المرحلة 6)

تم التحقق بقراءة تعريفات القاعدة فقط عبر `docs/sql/06-inspect-services.sql`
(بلا كتابة، وبلا تعديل مخطط أو سياسات). لا توجد RPCs للخدمات، لذلك الكتابة
مباشرة عبر `INSERT`/`UPDATE` بجلسة `authenticated` وRLS فقط.

### `services` — الأعمدة

| العمود | النوع | ملاحظة |
| --- | --- | --- |
| `id` | `uuid` | مفتاح أساسي، `gen_random_uuid()` |
| `name_ar` / `name_en` | `text NOT NULL` | قيد «غير فارغ» بعد القص |
| `description_ar` / `description_en` | `text NULL` | اختياري، يُخزَّن `NULL` بدل الفارغ |
| `default_price` | `numeric(12,2) NOT NULL DEFAULT 0` | يُرسل كنص عشري من التطبيق |
| `image_path` | `text NULL` | لا تُكتب من التطبيق (لا حِزمة خدمات) |
| `is_active` | `boolean NOT NULL DEFAULT true` | التعطيل بديل الحذف |
| `created_at` / `updated_at` | `timestamptz NOT NULL` | يديرهما النظام |

لا يوجد عمود تصنيف، ولا جدول `service_categories`/`categories` (فحص PostgREST
أعاد `PGRST205`)، لذلك لا تصنيفات في الواجهة.

### القيود والفهارس والمشغّلات والصلاحيات

| البند | التعريف المتحقق |
| --- | --- |
| `services_name_ar_not_blank` | `CHECK (length(TRIM(name_ar)) > 0)` |
| `services_name_en_not_blank` | `CHECK (length(TRIM(name_en)) > 0)` |
| `services_default_price_check` | `CHECK (default_price >= 0)` |
| `services_image_storage_path_only` | يمنع الفراغ والمخطط (`://`) والبدء بـ `/` |
| `services_pkey` | btree على `id` |
| `services_active_idx` | btree على `is_active` |
| `set_updated_at` | `BEFORE UPDATE` → `private.set_updated_at()` |
| `audit_row_change` | `AFTER INSERT OR UPDATE OR DELETE` → `private.write_audit_log()` |
| GRANT | `authenticated`: `SELECT, INSERT, UPDATE` — **بلا `DELETE`** |
| RLS | `services_dentist_all`، `ALL` لدور `authenticated`، `USING`/`WITH CHECK` = `private.is_active_dentist()` |

لا توجد دوال RPC للخدمات (`functions: []`)، ولا enums (`enums: []`).

### الحذف والتخزين والتصنيفات

- **الحذف:** غير متاح. `authenticated` لا يملك `DELETE`، و`invoice_items.service_id`
  مرجع بـ `ON DELETE SET NULL`. لذلك الإزالة الوحيدة هي التعطيل (`is_active`).
- **التخزين:** الحِزم الموجودة `clinic-assets` و`patient-images` فقط، وليست
  مخصصة للخدمات. لا رفع صور، ولا `getPublicUrl`. عند اعتماد حِزمة خاصة بالخدمات
  وسياساتها، تُضاف الصورة في مرحلة لاحقة دون تغيير العقد الحالي.
- **الفواتير:** `invoice_items` يخزّن `service_name_ar/en` و`unit_price`، فيجب أن
  تنسخ مرحلة الفوترة الاسم والسعر وقت الإصدار؛ تعديل كتالوج الخدمة لا يغيّر
  الفواتير السابقة.

## 5. مخطط الفواتير والمدفوعات المعتمد (المرحلة 7)

تم التحقق بقراءة تعريفات القاعدة فقط عبر `docs/sql/07-inspect-invoices.sql`
(بلا كتابة، وبلا تعديل مخطط أو سياسات أو دوال). الكتابة كلها عبر RPCs موجودة
بدور `SECURITY DEFINER` و`search_path` فارغ؛ الجداول تمنح `authenticated`
قراءة فقط.

### `invoices` — 19 عموداً

| العمود | النوع | ملاحظة |
| --- | --- | --- |
| `id` | `uuid` | مفتاح أساسي |
| `invoice_number` | `text NULL` | يُملأ عند الإصدار `PREFIX-YEAR-000001` |
| `patient_id` | `uuid NOT NULL` | مرجع المريض |
| `appointment_id` | `uuid NULL` | يجب أن يخص نفس المريض (يفرضه RPC الإنشاء) |
| `status` | `invoice_status` | `draft` / `issued` / `void` |
| `issue_date` | `date NOT NULL` | يُعاد ضبطه بتوقيت العيادة عند الإصدار |
| `due_date` | `date NULL` | لا يسبق تاريخ الإصدار عند الإصدار (`22007`) |
| `currency_code` | `text NULL` | يُملأ من إعدادات العيادة عند الإصدار |
| `subtotal_amount` | `numeric(12,2)` | مجموع البنود في القاعدة |
| `discount_amount` | `numeric(12,2)` | لا يتجاوز المجموع الفرعي |
| `tax_rate` / `tax_amount` | `numeric` | تُحسب فقط إذا `tax_enabled` |
| `total_amount` | `numeric(12,2)` | `subtotal - discount + tax` في القاعدة |
| `notes` | `text NULL` | نص حر |
| `issued_at` / `voided_at` | `timestamptz NULL` | طوابع الانتقال |
| `void_reason` | `text NULL` | مطلوب عند الإلغاء |

القيود المتحققة: `invoice_discount_not_over_subtotal`، `invoice_total_math`،
عدم سلبية المبالغ، وصيغة العملة. `authenticated`: `SELECT` فقط.

### `invoice_items` — 9 أعمدة

| العمود | النوع | ملاحظة |
| --- | --- | --- |
| `id` / `invoice_id` | `uuid` | المفتاح والمرجع |
| `service_id` | `uuid NULL` | `ON DELETE SET NULL` |
| `service_name_ar` / `service_name_en` | `text NOT NULL` | **لقطة تاريخية** |
| `quantity` | `numeric` | أكبر من صفر، منزلتان |
| `unit_price` | `numeric(12,2)` | لقطة سعر الخدمة |
| `line_total` | `numeric` | عمود مولّد |
| `created_at` | `timestamptz` | ترتيب البنود |

`authenticated`: `SELECT` فقط.

### `payments` — الدفعات النقدية

| العمود | النوع | ملاحظة |
| --- | --- | --- |
| `id` / `invoice_id` | `uuid` | المفتاح والمرجع |
| `amount` | `numeric(12,2) > 0` | لا يتجاوز المتبقي (يفرضه RPC) |
| `payment_method` | `text` | القيد `'cash'` فقط |
| `status` | `payment_status` | `posted` افتراضياً / `reversed` |
| `payment_date` | `timestamptz` | `now()` من القاعدة |
| `notes` | `text NULL` | اختياري |
| `reversed_at` / `reversal_reason` | `timestamptz/text NULL` | يملؤهما العكس |

`authenticated`: `SELECT` فقط.

### `invoice_balances` — عرض متحقق

- `security_invoker=true`، و`SELECT` ممنوح لـ `authenticated` فقط.
- يعيد صفاً واحداً لكل فاتورة مع `invoice_status`، `paid_amount` (مجموع
  `posted` فقط)، `remaining_balance = greatest(round(total-paid,2),0)`،
  و`payment_status`: `draft|void|paid|overdue|partially_paid|unpaid`.
- `overdue` يعتمد `clinic_settings.time_zone`، والعرض `CROSS JOIN`
  `clinic_settings`، فلا يعيد صفوفاً إذا غاب صف الإعدادات الوحيد.

### RPCs الفواتير والمدفوعات (10)

| الدالة | التوقيع | الإرجاع |
| --- | --- | --- |
| `create_draft_invoice` | `(p_patient_id uuid, p_appointment_id uuid = NULL, p_due_date date = NULL, p_notes text = NULL)` | `uuid` |
| `update_draft_invoice` | `(p_invoice_id uuid, p_due_date date, p_notes text)` | `uuid` |
| `add_invoice_item` | `(p_invoice_id uuid, p_service_id uuid, p_quantity numeric = 1, p_unit_price numeric = NULL)` | `uuid` |
| `update_invoice_item` | `(p_item_id uuid, p_quantity numeric, p_unit_price numeric)` | `uuid` |
| `remove_invoice_item` | `(p_item_id uuid)` | `uuid` |
| `set_invoice_discount` | `(p_invoice_id uuid, p_discount_amount numeric)` | `uuid` |
| `issue_invoice` | `(p_invoice_id uuid, p_due_date date = NULL)` | `text` (الرقم) |
| `void_invoice` | `(p_invoice_id uuid, p_reason text)` | `uuid` |
| `record_cash_payment` | `(p_invoice_id uuid, p_amount numeric, p_payment_date timestamptz = now(), p_notes text = NULL)` | `uuid` |
| `reverse_payment` | `(p_payment_id uuid, p_reason text)` | `uuid` |

قواعد مؤكدة من الأجسام: `add_invoice_item` ينسخ اسم الخدمة النشطة وسعرها
الافتراضي بـ `COALESCE` ويرفض الخدمة غير النشطة؛ `issue_invoice` يتطلب بنداً
واحداً على الأقل وعملة ومنطقة زمنية صالحتين، ويولّد الرقم عبر
`private.invoice_number_counters`، ويحسب الضريبة فقط عند `tax_enabled`؛
`record_cash_payment` يثبّت الطريقة `cash` ويطبع `now()` ويرفض ما يتجاوز
المتبقي؛ `void_invoice` يقبل المسودة/الصادرة ويرفض الدفعات المسجلة؛
`reverse_payment` يتطلب سبباً غير فارغ.

### ترجمة أخطاء RPCs

| SQLSTATE | المعنى في التطبيق |
| --- | --- |
| `42501` | `permission` — ليس طبيباً نشطاً |
| `P0002` | `not_found` / `patient_not_found` / `service_not_found` |
| `23503` | `appointment_mismatch` |
| `22023` | كمية/سعر/خصم/سبب/تاريخ/عملة/منطقة/ضريبة غير صالحة |
| `22007` | `invalid_due_date` — تاريخ الاستحقاق يسبق الإصدار |
| `22003` | `discount_exceeds_subtotal` / `payment_exceeds_balance` |
| `55000` | `already_void` / `already_reversed` / `has_posted_payments` / حالة غير مسموحة |

لا تُمرَّر رسائل القاعدة الخام إلى المتصفح، ولا تُطبع أي بيانات مالية أو شخصية
في السجلات.

## 6. ما تم التحقق منه فعلياً (قراءة فقط)

تم الاتصال بمشروع Supabase المضبوط في `.env.local` باستخدام المفتاح العام
(بدون طباعة أي قيمة سرية)، والنتائج التالية مؤكدة:

| الفحص | النتيجة |
| --- | --- |
| `GET /auth/v1/settings` | `200 OK` — المشروع يعمل والمفتاح العام مقبول |
| تسجيل الدخول بالبريد وكلمة المرور | مفعّل (`external.email = true`) |
| تسجيل حساب جديد | **مفعّل حالياً** (`disable_signup = false`) |
| تأكيد البريد الإلكتروني | مطلوب (`mailer_autoconfirm = false`) |
| مزوّدو الدخول الآخرون | معطّلون جميعاً (Google، Apple، Phone، …) |
| SAML / anonymous sign-in | معطّل |
| `GET /rest/v1/` (فهرس PostgREST) | `401` — `Secret API key required` |

### معنى نتيجة PostgREST

هذه النسخة من Supabase تقصر فهرس OpenAPI على المفاتيح السرية. لذلك **لا يمكن**
حصر الجداول أو الدوال عبر المفتاح العام، ولن نستخدم مفتاحاً سرياً في التطبيق.
الحصر الكامل يتطلب تنفيذ `docs/sql/00-inspect-schema.sql` في محرر SQL في لوحة
تحكم Supabase.

### مصدر بيانات حساب الطبيب حالياً

لا يُفترض وجود جدول ملفات شخصية قبل الفحص. لذلك يعتمد `requireDentist` الآن على
جلسة Supabase مُتحقَّق منها على الخادم + `app_metadata` الموثوقة، مع إمكانية ربط
اختياري بحساب واحد عبر متغيري بيئة على الخادم فقط. بعد اعتماد المخطط، إن وُجد
جدول ملف شخصي حقيقي، يُستبدل المصدر داخل
`src/infrastructure/auth/supabase-dentist-profile-repository.ts` دون تغيير
السياسة أو الواجهة. لا يُخمَّن اسم أي جدول أو عمود.

### ملاحظة أمنية تحتاج قراراً (لم يُغيَّر شيء)

تسجيل الحساب العام مفعّل. أي شخص يملك المفتاح العام (وهو مضمّن في حزمة المتصفح
بحكم كونه عاماً) يستطيع إنشاء حساب عبر واجهة Auth. لنظام داخلي بطبيب واحد
يُفضّل تعطيل `Allow new users to sign up` من
`Authentication → Sign In / Providers`. التغيير إعداد في اللوحة، ولم يُنفَّذ
لأنه يحتاج موافقة صريحة.

## 7. ما يغطيه سكربت الفحص العام

السكربت `docs/sql/00-inspect-schema.sql` يُنتج مستند JSON واحداً يغطي:

| المطلوب | المصدر في السكربت |
| --- | --- |
| الجداول والعروض ونوع كل منها و RLS | `public_tables` |
| الأعمدة والأنواع والافتراضيات و Identity | `columns` |
| القيود والمفاتيح الأجنبية | `constraints` |
| الفهارس | `indexes` |
| الـ enums وقيمها بالترتيب | `enums` |
| تعريفات العروض | `views` |
| الدوال و RPC: الوسائط، النتيجة، `SECURITY DEFINER`، الجسم | `functions` |
| المشغّلات (triggers) | `triggers` |
| سياسات RLS لكل جدول | `rls_policies` |
| الصلاحيات (GRANT) | `grants` |
| المتتاليات (sequences) | `sequences` |
| حِزم التخزين وسياساتها | `storage_buckets` |
| أعمدة `auth.users` المتاحة | `auth_user_columns` |
| الامتدادات المثبّتة | `extensions` |

السكربت **قراءة فقط**: لا يحتوي أي `INSERT` أو `UPDATE` أو `DELETE` أو `DDL`،
ولا يقرأ أي صفوف مرضى.

### طريقة التنفيذ

1. افتح Supabase Dashboard للمشروع.
2. `SQL Editor` → `New query`.
3. الصق كامل محتوى `docs/sql/00-inspect-schema.sql`.
4. `Run` ثم انسخ قيمة `inspection_report` الناتجة (JSON) وأرسلها.

## 8. قواعد إلزامية للتعامل مع القاعدة

1. **لا تخمين:** لا يُكتب أي استعلام قبل تأكيد أسماء الأعمدة وأنواعها.
2. **لا تعديل للمخطط أو السياسات** دون موافقة صريحة.
3. الدوال الحالية (إن وُجدت) لإنشاء المواعيد والفواتير والمدفوعات تُستخدم كما هي؛
   لا كتابة مباشرة على جداول محمية.
4. RLS لا يُعطَّل من التطبيق أو من أي سكربت إصلاح سريع.
5. أي دالة `SECURITY DEFINER` يجب مراجعة جسمها وصلاحيات `EXECUTE` عليها قبل
   استدعائها من طبقة Infrastructure.
6. لا تُنسخ بيانات مرضى إلى بيئة التطوير أو إلى السجلات.

## 9. القالب الذي سيُملأ بعد الفحص

تم توثيق ما تحقق فعلياً في الأقسام 1 و2 و3 و4 و5، وصار مخطط الفواتير والمدفوعات
معتمداً. يبقى هذا القالب لجدول سجل النشاط فقط (التقارير لم يُفحص مخططها بعد):

```
audit_log
  ...
```

المنفَّذ حتى الآن: إعدادات العيادة (المرحلة 2)، لوحة التحكم (المرحلة 3)،
المرضى (المرحلة 4)، المواعيد (المرحلة 5: قراءة مباشرة + كتابة عبر RPC فقط)،
الخدمات (المرحلة 6: قراءة/كتابة مباشرة عبر RLS بلا حذف)، والفواتير والمدفوعات
النقدية (المرحلة 7: قراءة من الجداول والعرض + كتابة عبر RPC فقط). التقارير
وسجل النشاط لم يبدأا.

## 10. المعلومات المفقودة (قائمة تحقق)

لا يمكن البدء بأي وحدة جديدة قبل الإجابة على كل بند يخصها:

- [x] أسماء الجداول والعروض الحقيقية اللازمة للوحة التحكم ونوع كل منها.
- [x] أعمدة جداول لوحة التحكم: الاسم، النوع، NULL، الافتراضي.
- [x] المفاتيح الأساسية والأجنبية للجداول المعتمدة، بما فيها
      `appointments.patient_id → patients(id) ON DELETE RESTRICT`. يبقى عدم
      استخدام `JOIN` مضمّن قراراً حتى لو وُجدت العلاقة.
- [x] قيم الـ enums بالترتيب (`appointment_status`, `invoice_status`,
      `payment_status`).
- [x] توقيع `get_dashboard_summary()`: بلا وسائط، `jsonb`، والمفاتيح المرجعة.
- [x] `get_dashboard_summary()` هي `SECURITY DEFINER`، و`EXECUTE` لـ
      `authenticated` و`postgres` فقط.
- [x] سياسات RLS لجداول لوحة التحكم الثلاثة (سياسة `ALL` لدور `authenticated`).
- [x] RPCs المواعيد الثلاثة: التواقيع والجسم والصلاحيات (`create_appointment`,
      `update_appointment`, `set_appointment_status`).
- [x] قيود المواعيد وفهارسها ومشغّلاتها (`appointments_valid_time`,
      `appointments_no_overlap`, `set_updated_at`, `audit_row_change`).
- [ ] جسم `private.assert_appointment_within_hours` وSQLSTATE الخاص به.
- [ ] وجود جدول/دالة لسجل النشاط (audit) وشكله.
- [x] جدول إعدادات العيادة: `clinic_settings` (Singleton) معتمد.
- [x] ساعات العمل: `clinic_working_hours` معتمدة، ومنع التعارض في القاعدة.
- [x] حِزمة التخزين الخاصة `clinic-assets` لشعار العيادة.
- [x] `services`: الأعمدة والقيود والفهارس والمشغّلات، وصلاحيات
      `authenticated` (`SELECT/INSERT/UPDATE` بلا `DELETE`)، وسياسة RLS
      `services_dentist_all`.
- [x] لا توجد RPCs للخدمات، ولا enums، ولا جدول تصنيفات، ولا حِزمة تخزين خاصة
      بالخدمات.
- [x] `invoice_items.service_id → services(id) ON DELETE SET NULL`، مع تخزين
      اسم الخدمة والسعر كنسخة تاريخية.
- [x] `invoices` و`invoice_items` و`payments`: الأعمدة والقيود والفهارس
      والمشغّلات، وصلاحية `SELECT` فقط لدور `authenticated`.
- [x] عرض `invoice_balances` بعَلَم `security_invoker=true` ومنح `SELECT`
      لـ `authenticated` فقط، مع معاني `paid_amount`/`remaining_balance`/
      `payment_status`.
- [x] RPCs الفواتير والمدفوعات العشر: التواقيع والنتيجة والأجسام و`SECURITY
      DEFINER` و`search_path` الفارغ وصلاحيات `EXECUTE` وSQLSTATE المترجمة.
- [ ] الامتدادات المثبّتة (خصوصاً ما يخص UUID أو البحث النصي العربي).
- [ ] أعمدة `auth.users` المتاحة فعلاً، ووجود جدول `profiles` مرتبط بها.
- [ ] هل توجد بيانات أولية (seed) للخدمات أو إعدادات العيادة؟

