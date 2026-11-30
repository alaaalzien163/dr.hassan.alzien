# سياق المشروع والقواعد الملزمة

> هذا الملف هو المرجع المختصر لأي جلسة عمل جديدة. اقرأه أولاً قبل أي تعديل.

## 1. هوية المشروع

نظام إدارة عيادة أسنان لمستخدم واحد: طبيب واحد، دور واحد، وصول داخلي فقط.
عربي افتراضياً (RTL) وإنجليزي كامل (LTR). لا واجهة عامة، ولا تسجيل حساب من داخل
التطبيق، ولا مستخدمين متعددين في هذا النطاق.

## 2. الحزمة التقنية المعتمدة

| العنصر | الإصدار المثبّت |
| --- | --- |
| Next.js | 16.4.6 (App Router، Turbopack، `cacheComponents`) |
| React | 19.3.0 |
| TypeScript | 5.9.3 (`strict: true`) |
| Tailwind CSS | 4.3.3 (إعداد CSS-first، بلا `tailwind.config`) |
| next-intl | 4.16.1 |
| @supabase/ssr | 0.12.7 |
| @supabase/supabase-js | 2.119.2 |
| zod | 4.6.7 |
| lucide-react | 1.80.0 |
| Node.js | 22.19.0 |

لا تُرقَّ نسخة أو تُضاف حزمة دون سبب مكتوب وموافقة.

## 3. قواعد إلزامية

### قاعدة البيانات
1. **لا تخمين.** لا يُكتب أي استعلام قبل معرفة الأعمدة والأنواع والتواقيع الحقيقية.
2. **لا تعديل للمخطط أو RLS** أو أي سياسة دون موافقة صريحة من المستخدم.
3. استخدم الـ RPC الموجودة كما هي؛ لا كتابة مباشرة على جداول محمية.
4. لا تُعطَّل RLS أبداً، ولا يُستخدم مفتاح `service_role` في التطبيق.
5. لا تُنسخ بيانات مرضى إلى السجلات أو بيئة التطوير.
6. راجع جسم أي دالة `SECURITY DEFINER` وصلاحيات `EXECUTE` عليها قبل استدعائها.

### الأسرار والبيئة
7. لا تُطبع قيم متغيرات البيئة أو المفاتيح في السجلات أو الردود.
8. `.env.local` ملك المستخدم: لا يُستبدل ولا يُعاد إنشاؤه. يُقرأ فقط.
9. لا تُضاف أسرار خادم إلى متغيرات `NEXT_PUBLIC_*`.

### المعمارية
10. الاتجاه واحد: `Domain ← Application ← Infrastructure`، و`Presentation` في الأعلى.
11. `domain/` لا يعرف React أو Next أو Supabase. `application/` لا يعرف `next/*`.
12. كل وصول لقاعدة البيانات يمر عبر `infrastructure/` خلف عقد في `domain/`.
13. المتغيرات والأسماء البرمجية بالإنجليزية؛ كل نص توضيحي وتقرير بالعربية.
14. كل كود التطبيق داخل `src/`: `src/app` للصفحات، والطبقات في `src/domain`
    و`src/application` و`src/infrastructure` و`src/presentation`، مع `src/lib`
    و`src/types` و`src/i18n` و`src/messages`. لا يُعاد نقلها إلى الجذر.
15. `src/types/database.ts` أنواع مولّدة فقط. يُضاف إليها ما تم فحصه واعتماده
    فعلياً فقط (إعدادات العيادة، ساعات العمل، مخطط لوحة التحكم، RPCs المواعيد
    الثلاثة، وجدول `services`)، ولا تُخمَّن جداول أو أعمدة.

### النطاق
16. لا تُنفَّذ ميزة قبل مرحلتها المعتمدة.
17. لا تُعرض بيانات وهمية كأنها حقيقية. الحالة الفارغة تُعرض كحالة فارغة.
18. كل مرحلة تُغلق بـ `typecheck` + `lint` + `build`، وتُسجّل النتائج الفعلية في
    `docs/testing-report.md`. لا تُعلن نتيجة لم تُشغَّل.

## 4. الحالة الحالية

- **المرحلة 0 (الفحص المعماري):** مكتملة — انظر `docs/architecture.md`.
- **المرحلة 1 (الأساس والمصادقة):** مكتملة — بنية `src/`، تدويل كامل، تصميم
  وهيكل تطبيق (Sidebar + Header + ProfileMenu + قائمة جوال)، عملاء Supabase،
  دخول/خروج، استعادة كلمة المرور وتعيينها، التحقق من حساب الطبيب النشط، وحماية
  مسارات مزدوجة (proxy + DAL).
- **ما لم يُختبر:** تسجيل دخول ناجح بحساب الطبيب الحقيقي، وحفظ الجلسة بعده،
  ولوحة التحكم بعد الدخول. مسار فشل الدخول واستعادة كلمة المرور مُختبران فعلياً.
- **المرحلة 2 (إعدادات العيادة):** مكتملة الكود على الجدولين المعتمدين
  (`clinic_settings` و`clinic_working_hours`) وحِزمة `clinic-assets`؛ عمليات
  القراءة/الكتابة الحقيقية بحساب الطبيب لم تُختبر بعد.
- **المرحلة 3 (لوحة التحكم):** مكتملة الكود على مخطط متحقق
  (`patients`, `appointments`, `invoices`, `invoice_balances`,
  `get_dashboard_summary()`). كل الأرقام من الـ RPC والجداول، ولا حساب مالي في
  JavaScript. تحقق فعلي: 60/60 فحص وحدة، وRLS يرفض غير المصادق، والمسار محمي
  في اللغتين. تحميل الصفحة بحساب الطبيب لم يُختبر بعد.
- **المرحلة 4 (المرضى):** مكتملة الكود على أعمدة `patients` المتحققة وحِزمة
  `patient-images` الخاصة. قائمة/بحث/ترقيم، إنشاء، تعديل، ملف، أرشفة/استعادة،
  وصور بروابط موقّعة. 109/109 فحص وحدة، وكل المسارات محمية، وRLS يرفض الزائر.
  العمليات الحقيقية بحساب الطبيب (وخصوصاً رفع/عرض الصور) لم تُختبر بعد.
- **المرحلة 5 (المواعيد):** مكتملة الكود على `appointments` و`clinic_working_hours`
  وRPCs الثلاثة المتحققة (`create_appointment`، `update_appointment`،
  `set_appointment_status`). تقويم يوم/أسبوع/قائمة، إنشاء، تعديل، تفاصيل، تغيير
  حالة، وإلغاء بسبب اختياري. كل الكتابات عبر RPC فقط، بلا `insert/update/delete`
  مباشر. 186/186 فحص وحدة، وكل المسارات محمية. القراءة/الكتابة الحقيقية بحساب
  الطبيب لم تُختبر بعد.
- **المرحلة 6 (الخدمات):** مكتملة الكود على جدول `services` المتحقق. قائمة/
  بحث/تصفية/ترقيم، إنشاء، تعديل، تفاصيل، وتفعيل/تعطيل. الكتابة مباشرة عبر
  `INSERT`/`UPDATE` بجلسة `authenticated` وRLS `services_dentist_all`، بلا
  `service_role` وبلا حذف (`authenticated` لا يملك `DELETE`). السعر وحدات صغرى
  صحيحة. لا تصنيفات (لا عمود/جدول) ولا صور (لا حِزمة خدمات). 44/44 فحص وحدة،
  وكل المسارات محمية. العمليات الحقيقية بحساب الطبيب لم تُختبر بعد، والمرحلة
  لا تُعدّ مقبولة نهائياً قبلها.
- **المرحلة 7 (الفواتير والمدفوعات النقدية):** مكتملة الكود على المخطط المتحقق
  (`invoices`, `invoice_items`, `payments`, `invoice_balances`، وRPCs الفواتير
  التسعة + `record_cash_payment` + `reverse_payment`). قائمة/بحث/فلاتر، مسودة
  وبنود وخصم، إصدار برقم من القاعدة، تفاصيل، طباعة A4 بلا هيكل تطبيق، دفعات
  نقدية كاملة/جزئية، عكس دفعة بسبب، وإلغاء. كل الكتابات عبر RPC فقط، والقراءة من
  `invoice_balances` (`security_invoker=true`)، والمبالغ وحدات صغرى صحيحة.
  50/50 فحص وحدة، وكل المسارات محمية. لم تُنشأ أي فاتورة/دفعة حقيقية، والمرحلة
  لا تُعدّ مقبولة قبل قائمة التحقق اليدوية بحساب الطبيب.
- **المرحلة 8+ (التقارير وسجل النشاط):** لم تبدأ؛ تحتاج فحص مخططها أولاً.

### مصدر بيانات حساب الطبيب (مؤقت)

لا يوجد جدول ملفات شخصية معتمد بعد، لذلك يُشتق الحساب من جلسة Supabase
المُتحقَّق منها + `app_metadata` الموثوقة. يمكن تقييد النظام بحساب واحد عبر
`AUTHORIZED_DENTIST_ID` و/أو `AUTHORIZED_DENTIST_EMAIL` (خادم فقط). عند اعتماد
المخطط يُستبدل ذلك داخل `SupabaseDentistProfileRepository` فقط.

## 5. نقطة الحجب الحالية

فهرس PostgREST بالمفتاح العام يعيد `401 Secret API key required`، لذلك لا يمكن
حصر الجداول والدوال عبر المفتاح العام. الحصر يتم بتنفيذ:

```
docs/sql/00-inspect-schema.sql   (قراءة فقط، بلا أي كتابة)
```

في `Supabase Dashboard → SQL Editor`، ثم إرسال JSON الناتج. تم ذلك لمخطط لوحة
التحكم واعتُمد في `docs/database-schema-map.md` §2، ثم لمخطط المواعيد عبر
`docs/sql/05-inspect-appointments.sql` واعتُمد في §3، ثم لمخطط الخدمات عبر
`docs/sql/06-inspect-services.sql` واعتُمد في §4، ثم لمخطط الفواتير والمدفوعات
عبر `docs/sql/07-inspect-invoices.sql` واعتُمد في §5. ما تبقّى: التقارير،
سجل النشاط، والمشغّلات، وأي RPC تستخدمها الوحدات القادمة.

حِزمة `patient-images` موجودة (رفض المسار العام `NoSuchBucket`)، لكن سياسات
الكائنات على مستوى الملف (رفع/قراءة/حذف بجلسة الطبيب) لم تُتحقق بعد؛ تحتاج
كائناً مرفوعاً فعلياً بجلسة مصادقة.

## 6. خريطة الملفات المهمة

| المسار | الدور |
| --- | --- |
| `src/proxy.ts` | حل اللغة + تحديث الجلسة + تحويلات الحماية |
| `src/app/[locale]/layout.tsx` | `<html dir lang>` + مزوّد الترجمة + الخطوط |
| `src/app/[locale]/(auth)/login` | صفحة الدخول (عامة) |
| `src/app/[locale]/(auth)/forgot-password` | طلب رابط الاستعادة |
| `src/app/[locale]/(auth)/reset-password` | تعيين كلمة مرور جديدة |
| `src/app/auth/callback/route.ts` | استقبال روابط Supabase وكوكيز الجلسة |
| `src/app/[locale]/(app)/layout.tsx` | حماية + هيكل التطبيق |
| `src/app/[locale]/(app)/dashboard` | لوحة التحكم (محمية) — المرحلة 3 |
| `src/app/[locale]/(app)/settings` | إعدادات العيادة الكاملة (محمية) |
| `src/presentation/server/dashboard.ts` | تركيب بيانات اللوحة وحالات الإعداد والخطأ |
| `src/presentation/features/dashboard` | بطاقات KPI والقوائم والحالات + أدوات التنسيق |
| `src/application/use-cases/dashboard` | قراءة اللوحة + قراءة إعدادات بلا كتابة |
| `src/infrastructure/dashboard` | مستودع Supabase للوحة والتحويلات وترجمة الأخطاء |
| `src/presentation/features/settings` | Server Actions + نماذج الإعدادات ومحرر الساعات |
| `src/infrastructure/clinic` | مستودعات Supabase للإعدادات والساعات والشعار |
| `src/app/[locale]/(app)/patients` | قائمة المرضى + إضافة + ملف + تعديل (محمية) — المرحلة 4 |
| `src/presentation/server/patients.ts` | تركيب بيانات المرضى والصور لكل طلب |
| `src/presentation/features/patients` | Server Actions + الجدول/البحث/النماذج/الملف/الأرشفة |
| `src/application/use-cases/patients` | إنشاء/تعديل/قائمة/أرشفة/استعادة/تكرار/صور |
| `src/infrastructure/patients` | مستودع المرضى + تخزين `patient-images` + التحويلات |
| `src/app/[locale]/(app)/appointments` | يوم/أسبوع/قائمة + إضافة + تفاصيل + تعديل (محمية) — المرحلة 5 |
| `src/presentation/server/appointments.ts` | تركيب خدمات المواعيد ومحمّلات الصفحات |
| `src/presentation/features/appointments` | Server Actions + التقويم/القائمة/النموذج/التفاصيل/الحالة |
| `src/application/use-cases/appointments` | إنشاء/تعديل/حالة/قراءة/قائمة/نطاق/بحث مرضى/فتحة |
| `src/infrastructure/appointments` | مستودع Supabase + RPCs + التحويلات وترجمة الأخطاء |
| `src/app/[locale]/(app)/services` | قائمة/إضافة/تفاصيل/تعديل الخدمات (محمية) — المرحلة 6 |
| `src/presentation/server/services.ts` | تركيب خدمات الكتالوج ومحمّلات الصفحات |
| `src/presentation/features/services` | Server Actions + الجدول/البحث/النموذج/التفاصيل/التفعيل |
| `src/application/use-cases/services` | إنشاء/تعديل/قراءة/قائمة/تفعيل |
| `src/infrastructure/services` | مستودع Supabase للخدمات + التحويلات وترجمة الأخطاء |
| `src/app/[locale]/(app)/invoices` | قائمة + مسودة + إصدار + تفاصيل + تعديل (محمية) — المرحلة 7 |
| `src/app/[locale]/(print)/invoices/[id]/print` | طباعة A4 بلا هيكل التطبيق (محمية) — المرحلة 7 |
| `src/app/[locale]/(app)/payments` | سجل الدفعات النقدية والعكس (محمية) — المرحلة 7 |
| `src/presentation/server/invoices.ts` | تركيب الفواتير/الدفعات ومحمّلات الصفحات |
| `src/presentation/features/invoices` | Server Actions + القوائم/المحرر/الحوارات/الطباعة |
| `src/application/use-cases/{invoices,payments}` | إنشاء/بنود/خصم/إصدار/إلغاء/دفع/عكس/قراءة |
| `src/infrastructure/{invoices,payments}` | مستودعا Supabase + RPCs + التحويلات والأخطاء |
| `src/app/[locale]/(app)/reports` | صفحة هيكلية «قريباً» (محمية) |
| `src/presentation/server/auth.ts` | DAL: `getCurrentDentist` / `requireDentist` |
| `src/infrastructure/config/env.ts` | قراءة إعداد Supabase بأمان |
| `src/infrastructure/config/dentist-binding.ts` | ربط اختياري بحساب واحد |
| `src/i18n/config.ts` | اللغات، الاتجاه، أدوات المسار |
| `src/messages/{ar,en}.json` | كل النصوص المركزية |
| `src/types/database.ts` | أنواع Supabase للجداول/العرض/الدوال المتحققة فقط |
| `docs/sql/00-inspect-schema.sql` | فحص القاعدة (قراءة فقط) |
