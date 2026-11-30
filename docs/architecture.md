# معمارية النظام

## 0. بيئة التشغيل المكتشفة

| العنصر | القيمة الفعلية | ملاحظة |
| --- | --- | --- |
| Next.js | 16.4.6 | App Router + Turbopack، `middleware` أصبح `proxy.ts` |
| React / React DOM | 19.3.0 | متوافقان مع Next 16 |
| TypeScript | 5.9.3 | `strict: true`، `moduleResolution: "bundler"`، alias `@/*` → `./src/*` |
| Tailwind CSS | 4.3.3 | إعداد CSS-first داخل `src/app/globals.css`، لا `tailwind.config.*` |
| Node.js | 22.19.0 | npm 10.9.3 |
| next-intl | 4.16.1 | يستخدم `next/root-params` |
| Supabase | `@supabase/ssr` 0.12.7 / `supabase-js` 2.119.2 | المفتاح العام فقط |
| zod | 4.6.7 | تحقق المدخلات |

**بنية المجلدات:** كل كود التطبيق داخل `src/`. صفحات Next.js في `src/app`،
والطبقات في `src/domain` و`src/application` و`src/infrastructure`
و`src/presentation`، مع `src/lib` و`src/types` و`src/i18n` و`src/messages`.
alias `@/*` يشير إلى `./src/*`.

**إعدادات Next الفعّالة:** `cacheComponents: true`، `partialPrefetching: true`،
`experimental.agentFeedback: true`، `experimental.serverActions.bodySizeLimit: "6mb"`
(لأن حد رفع الشعار 5 ميجابايت)، وقاعدة Turbopack لـ CSS.

## 1. النطاق

نظام إدارة عيادة أسنان لمستخدم واحد (طبيب واحد، دور واحد). الوصول داخلي فقط،
ولا توجد واجهة عامة أو تسجيل حساب. اللغة العربية هي الافتراضية (RTL)،
والإنجليزية مدعومة بالكامل (LTR).

## 2. الطبقات والاعتماديات

نستخدم Clean Architecture عملياً، بقاعدة اتجاه واحد للاعتماديات:

```
Domain  ←  Application  ←  Infrastructure
                    ↖            ↑
                      Presentation
```

| الطبقة | المسار | مسموح لها بالاعتماد على | ممنوع عليها |
| --- | --- | --- | --- |
| Domain | `src/domain/` | TypeScript فقط | React، Next.js، Supabase، fetch، `process.env` |
| Application | `src/application/` | `domain/`، `zod` | React، Next.js، Supabase، `next/*` |
| Infrastructure | `src/infrastructure/` | `domain/`، حزم خارجية (`@supabase/*`، `next/headers`) | `presentation/` |
| Presentation | `src/presentation/`، `src/app/` | كل الطبقات الداخلية | منطق قاعدة بيانات مباشر |

`src/lib` و`src/types` مشتركة: `lib` لأدوات عرض عامة (مثل `cn`) و`types` لأنواع
قاعدة البيانات المولّدة. لا منطق أعمال فيهما.

### البنية الحالية

```
src/
  app/
    auth/callback/route.ts              # استقبال روابط Supabase (PKCE / token_hash)
    [locale]/layout.tsx                 # <html lang dir> + مزوّد next-intl + الخطوط
    [locale]/page.tsx                   # تحويل إلى /{locale}/dashboard
    [locale]/(auth)/login/page.tsx      # تسجيل الدخول
    [locale]/(auth)/forgot-password/    # طلب رابط الاستعادة
    [locale]/(auth)/reset-password/     # تعيين كلمة مرور جديدة
    [locale]/(app)/layout.tsx           # حماية + AppShell داخل Suspense
    [locale]/(app)/dashboard/page.tsx   # لوحة تحكم المرحلة 3 (بيانات حقيقية)
    [locale]/(app)/dashboard/loading.tsx# هيكل تحميل بلا أرقام
    [locale]/(app)/settings/page.tsx    # إعدادات العيادة (المرحلة 2)
    [locale]/(app)/patients/...         # قائمة + إضافة + ملف + تعديل (المرحلة 4)
    [locale]/(app)/appointments/...     # يوم/أسبوع/قائمة + إضافة + تفاصيل + تعديل (المرحلة 5)
    [locale]/(app)/services/...         # قائمة + إضافة + تفاصيل + تعديل (المرحلة 6)
    [locale]/(app)/invoices/...         # قائمة + مسودة + إصدار + تفاصيل + تعديل (المرحلة 7)
    [locale]/(app)/payments/page.tsx    # سجل الدفعات النقدية والعكس (المرحلة 7)
    [locale]/(print)/invoices/[id]/print/page.tsx  # طباعة A4 بلا هيكل التطبيق
    [locale]/(app)/reports/page.tsx     # صفحة هيكلية «قريباً» محمية
    [locale]/not-found.tsx | error.tsx | loading.tsx
    globals.css                         # Tailwind 4 + الثيم + @font-face

  domain/
    entities/authenticated-user.ts
    entities/dentist-profile.ts         # المستخدم + isActive / isAuthorized
    entities/clinic-settings.ts         # كيان الإعدادات + الحقول القابلة للكتابة
    entities/working-hours.ts           # فترة عمل (weekday 0..6)
    entities/dashboard-summary.ts       # ملخص RPC (أرقام مقروءة فقط)
    entities/dashboard-appointment.ts   # موعد لوحة التحكم + حالة المريض الاختيارية
    entities/dashboard-invoice.ts       # فاتورة من invoice_balances
    entities/dashboard-patient.ts       # id + الاسم + الهاتف فقط
    entities/appointment.ts             # موعد + حالات + مدخلات/استعلامات القائمة
    entities/service.ts                 # خدمة + حالات التصفية + مدخلات النموذج
    entities/invoice.ts                 # فاتورة/بند/رصيد/تفاصيل + مدخلات وكتالوج
    entities/payment.ts                 # دفعة نقدية + قائمة + مدخلات الدفع والعكس
    policies/dentist-access.ts          # سياسة نقية مشتركة بين proxy وDAL
    policies/clinic-settings.ts         # رمز الدولة/العملة/المنطقة الزمنية
    policies/clinic-time.ts             # حدود اليوم بتوقيت العيادة + DST
    policies/dashboard.ts               # حالات المواعيد والفواتير والعملات
    policies/appointment.ts             # الحالات + المدة + احتواء فترة العمل + UUID
    policies/service.ts                 # تطبيع النص/البحث + تحويل السعر
    policies/money.ts                   # وحدات صغرى صحيحة + تحليل/تنسيق الأطراف
    policies/invoice.ts                 # الحالات + الصلاحيات + التواريخ + الأسباب
    policies/working-hours.ts           # ترتيب الأوقات وكشف التعارض
    errors/auth-error.ts
    errors/clinic-data-error.ts
    errors/dashboard-data-error.ts
    errors/appointment-error.ts         # أكواد أخطاء المواعيد المحدودة
    errors/service-error.ts             # أكواد أخطاء الخدمات
    errors/invoice-error.ts             # أكواد أخطاء الفواتير والمدفوعات
    repositories/auth-repository.ts
    repositories/dentist-profile-repository.ts
    repositories/clinic-settings-repository.ts
    repositories/working-hours-repository.ts
    repositories/clinic-asset-repository.ts
    repositories/dashboard-repository.ts
    repositories/appointment-repository.ts # قراءة مباشرة + كتابة عبر RPC فقط
    repositories/service-repository.ts  # قراءة + INSERT/UPDATE بلا حذف
    repositories/invoice-repository.ts  # قراءة + RPCs الفواتير فقط
    repositories/payment-repository.ts  # قراءة + RPC الدفع والعكس فقط

  application/
    result.ts
    clinic-error.ts                     # تحويل أخطاء الطبقات إلى أكواد
    dashboard-error.ts                  # تحويل أخطاء لوحة التحكم
    appointment-error.ts                # تحويل أخطاء المواعيد + أخطاء الحقول
    validation/auth.ts                  # تسجيل الدخول
    validation/password.ts              # الاستعادة + سياسة كلمة المرور
    validation/clinic-settings.ts       # مخططات الإعدادات وساعات العمل
    validation/clinic-logo.ts           # حد الحجم والنوع والتحقق من البايتات
    validation/appointment.ts           # نموذج الموعد + تغيير الحالة + معاملات القائمة
    validation/service.ts               # نموذج الخدمة + معاملات القائمة
    validation/invoice.ts               # نماذج الفاتورة/الدفع + معاملات القوائم
    use-cases/auth/sign-in.use-case.ts
    use-cases/auth/sign-out.use-case.ts
    use-cases/auth/request-password-reset.use-case.ts
    use-cases/auth/update-password.use-case.ts
    use-cases/auth/verify-dentist-access.use-case.ts
    use-cases/dashboard/get-dashboard.use-case.ts
    use-cases/dashboard/get-clinic-settings-snapshot.use-case.ts
    use-cases/settings/get-clinic-settings.use-case.ts
    use-cases/settings/update-clinic-settings.use-case.ts
    use-cases/settings/update-default-language.use-case.ts
    use-cases/settings/upload-clinic-logo.use-case.ts
    use-cases/settings/get-working-hours.use-case.ts
    use-cases/settings/save-working-hours.use-case.ts
    use-cases/settings/delete-working-hour.use-case.ts
    use-cases/appointments/create-appointment.use-case.ts
    use-cases/appointments/update-appointment.use-case.ts
    use-cases/appointments/change-appointment-status.use-case.ts
    use-cases/appointments/get-appointment.use-case.ts
    use-cases/appointments/list-appointments.use-case.ts
    use-cases/appointments/get-appointments-for-range.use-case.ts
    use-cases/appointments/search-selectable-patients.use-case.ts
    use-cases/appointments/resolve-appointment-slot.ts
    use-cases/invoices/invoice-input.ts  # تحويل النماذج إلى وحدات صغرى مرة واحدة
    use-cases/invoices/create-draft-invoice.use-case.ts
    use-cases/invoices/update-draft-invoice.use-case.ts
    use-cases/invoices/add-invoice-item.use-case.ts
    use-cases/invoices/update-invoice-item.use-case.ts
    use-cases/invoices/remove-invoice-item.use-case.ts
    use-cases/invoices/set-invoice-discount.use-case.ts
    use-cases/invoices/issue-invoice.use-case.ts
    use-cases/invoices/void-invoice.use-case.ts
    use-cases/invoices/record-cash-payment.use-case.ts
    use-cases/invoices/list-invoices.use-case.ts
    use-cases/invoices/get-invoice-detail.use-case.ts
    use-cases/invoices/get-invoice-options.use-case.ts
    use-cases/payments/list-payments.use-case.ts
    use-cases/payments/list-invoice-payments.use-case.ts
    use-cases/payments/reverse-payment.use-case.ts

  infrastructure/
    auth/supabase-auth-repository.ts
    auth/supabase-dentist-profile-repository.ts
    auth/supabase-user-mapper.ts
    clinic/supabase-clinic-settings-repository.ts
    clinic/supabase-working-hours-repository.ts
    clinic/supabase-clinic-asset-repository.ts
    clinic/supabase-clinic-mappers.ts
    clinic/supabase-clinic-error.ts
    dashboard/supabase-dashboard-repository.ts
    dashboard/supabase-dashboard-mappers.ts
    dashboard/supabase-dashboard-error.ts
    appointments/supabase-appointment-repository.ts # قراءة + RPCs الكتابة الثلاثة
    appointments/supabase-appointment-mappers.ts
    appointments/supabase-appointment-error.ts      # ترجمة SQLSTATE إلى أكواد
    services/supabase-service-repository.ts
    services/supabase-service-mappers.ts
    services/supabase-service-error.ts
    invoices/supabase-invoice-repository.ts          # قراءة + RPCs الفواتير
    invoices/supabase-invoice-mappers.ts
    invoices/supabase-invoice-error.ts
    payments/supabase-payment-repository.ts          # قراءة + RPC الدفع والعكس
    payments/supabase-payment-mappers.ts
    config/env.ts                       # إعداد Supabase العام بدون طباعة القيم
    config/dentist-binding.ts           # ربط اختياري بحساب واحد (server-only)
    supabase/server-client.ts           # Server Components / Server Actions
    supabase/browser-client.ts          # عميل المتصفح (lazy)
    supabase/proxy-client.ts            # تحديث الجلسة داخل proxy
    supabase/route-client.ts            # كتابة كوكيز آمنة داخل Route Handler

  presentation/
    server/auth.ts                      # DAL: getCurrentDentist / requireDentist
    server/clinic-settings.ts           # تركيب خدمات الإعدادات وتحميل الصفحة
    server/dashboard.ts                 # تركيب لوحة التحكم وتحميلها
    server/appointments.ts              # تركيب خدمات المواعيد + محمّلات الصفحات
    server/services.ts                  # تركيب خدمات الخدمات + محمّلات الصفحات
    server/invoices.ts                  # تركيب الفواتير/الدفعات + محمّلات الصفحات
    features/auth/...                   # Actions + مكوّنات المصادقة
    features/locale/actions/...         # تبديل اللغة عبر Server Action
    features/dashboard/components/...   # بطاقات KPI + القوائم + الحالات + skeleton
    features/dashboard/format.ts        # تنسيق الأرقام والعملة والتواريخ والحالات
    features/appointments/actions/...   # إنشاء/تعديل/تغيير حالة/بحث مرضى
    features/appointments/components/... # يوم/أسبوع/قائمة + نموذج + تفاصيل + حالة
    features/appointments/lib/...       # تقويم + تنسيق + روابط + شارات حالة
    features/services/actions/...       # إنشاء/تعديل/تفعيل الخدمة
    features/services/components/...    # قائمة + نموذج + تفاصيل
    features/invoices/actions/...       # كل كتابة فاتورة/دفع + بحث المرضى
    features/invoices/components/...    # قوائم + محرر مسودة + حوارات + طباعة
    features/invoices/lib/...           # تنسيق + روابط + شارات حالة
    features/settings/actions/...       # Server Actions للإعدادات والساعات والشعار
    features/settings/components/...    # نماذج الإعدادات + محرر ساعات العمل
    components/{ui,brand,layout}/...    # نظام التصميم + AppShell + ProfileMenu
    components/layout/profile-menu.tsx  # قائمة المستخدم (الملف، اللغة، الخروج)
    components/layout/module-placeholder.tsx  # رسالة «الوحدة جاهزة للربط»

  lib/cn.ts
  types/database.ts                     # لقطة متحققة: جدولا الإعدادات + جداول/عرض/دالة لوحة التحكم
  i18n/config.ts | request.ts
  messages/{ar,en}.json
  proxy.ts                              # اللغة + الجلسة + التحويلات

docs/sql/00-inspect-schema.sql          # فحص قاعدة البيانات (قراءة فقط)
docs/sql/05-inspect-appointments.sql     # فحص مواعيد المرحلة 5 (قراءة فقط)
public/fonts/                           # Cairo + Inter مستضافة ذاتياً
```

## 3. تدفق الطلب

```
Request
  └─ src/proxy.ts
       0) /auth/*            → تمرير مباشر (يتولى كتابة الكوكيز بنفسه)
       1) بدون بادئة لغة     → 307 إلى /{defaultLocale}/...
       2) تحديث جلسة Supabase وتمرير الكوكيز المُدوّرة
       3) غير مسجّل + مسار محمي → 307 إلى /{locale}/login
          حساب موقوف/غير مصرح  → 307 إلى /{locale}/login?reason=...
          مسجّل + /login        → 307 إلى /{locale}/dashboard
  └─ src/app/[locale]/layout.tsx        (params + messages)
  └─ src/app/[locale]/(app)/layout.tsx
       <Suspense fallback={AppShellSkeleton}>
         requireDentist(locale) → DAL → Supabase getUser + VerifyDentistAccess
         AppShell(profile, locale) { children }
       </Suspense>
```

### لماذا التحقق مرتين؟

- `proxy.ts` تحقق «متفائل» سريع يمنع الوصول قبل بدء العرض.
- `requireDentist` تحقق نهائي قريب من البيانات (نمط DAL)، ولا يُعتمد على الـ
  proxy وحده. هذا يمنع تسريب أي محتوى محمي حتى لو تعطّل الـ proxy.

كلاهما يستدعي نفس الدالة النقية `resolveDentistAccess` من طبقة Domain، فلا
يمكن أن يختلف القرار بين الطبقتين.

### سلوك التدهور عند غياب الإعداد

إذا لم يكن `.env.local` مكتملاً:

- `readSupabaseEnv()` تُعيد `null`، فلا يُنشأ أي عميل Supabase.
- الـ proxy يمرّر الطلب دون تحقق (لا يوجد ما يتحقق به).
- `requireDentist` ترى مستخدماً غير موجود فتحوّل إلى صفحة الدخول.
- محاولة الدخول أو الاستعادة تُظهر رسالة `configuration` الواضحة.

هذا يسمح بتشغيل الواجهة وتطويرها قبل ربط المشروع، دون أي بيانات وهمية.

## 4. المصادقة

- المزوّد: Supabase Auth (بريد + كلمة مرور فقط، لا OAuth ولا تسجيل حساب).
- `@supabase/ssr` يدير الجلسة في كوكيز يعيدها الخادم (`SameSite=Lax`)، ولا
  تُخزَّن الجلسة في `localStorage`.
- `proxy.ts` هو المكان الوحيد الذي يكتب كوكيز الجلسة المُدوّرة. عميل Server
  Components يحاول الكتابة ويفشل بهدوء (سلوك متوقع ومقصود). استثناء مقصود:
  `auth/callback` يكتب على الاستجابة التي ستصل للمتصفح.
- `signInAction` يتحقق بـ `signInSchema` ثم `SignInUseCase`، وبعد نجاح بيانات
  الدخول يتحقق من الملف الشخصي عبر `VerifyDentistAccessUseCase`. إن لم يكن
  الحساب نشطاً/مصرحاً له تُنهى الجلسة فوراً وتُعرض رسالة مناسبة.
- أخطاء Supabase تُترجم إلى `AuthErrorCode` محدودة، ولا يُعاد نص الخطأ الأصلي
  إلى المتصفح: `invalid_credentials`، `email_not_confirmed`، `rate_limited`،
  `account_inactive`، `not_authorized`، `weak_password`، `same_password`،
  `session_expired`، `unexpected`.
- `signOutAction` ينهي الجلسة ثم يحوّل إلى صفحة الدخول.

### التحقق من حساب الطبيب

المعيار الحالي (قبل اعتماد جدول الملفات الشخصية):

1. يُقرأ المستخدم من جلسة Supabase مُتحقَّق منها على الخادم (`auth.getUser()`).
2. يُقارن معرّف المستخدم القادم من الجلسة مع المعرّف المطلوب؛ أي اختلاف يُرفض.
3. `isActive` تُستنتج من `app_metadata` الموثوقة (قابلة للكتابة بمفتاح الخدمة
   فقط): `status`/`dentist_status` بقيم `inactive|suspended|disabled`، أو
   `is_active`/`dentist_active`/`active === false`.
4. `isAuthorized` يمكن تقييدها بحساب واحد عبر متغيري بيئة على الخادم فقط:
   `AUTHORIZED_DENTIST_ID` و/أو `AUTHORIZED_DENTIST_EMAIL`. عند تركهما فارغين
   يُقبل الحساب الموثّق الوحيد (النطاق الحالي).

بعد اعتماد مخطط القاعدة تُستبدل الخطوة 3 باستعلام جدول الملف الشخصي الحقيقي
داخل `SupabaseDentistProfileRepository` فقط، دون تغيير الطبقات الأخرى.

### استعادة كلمة المرور

```
/login → /forgot-password
   → requestPasswordResetAction (Server Action)
   → Supabase resetPasswordForEmail(redirectTo = /auth/callback?locale=..&next=..)
   → بريد يحتوي رابطاً
   → /auth/callback
        • PKCE:  ?code=...            → exchangeCodeForSession
        • OTP:   ?token_hash=&type=recovery → verifyOtp
        • implicit: #access_token=... → /{locale}/reset-password fallback في المتصفح
   → /{locale}/reset-password?verified=1
   → updatePasswordAction → Supabase updateUser({ password })
   → /{locale}/dashboard
```

الرسالة بعد طلب الرابط عامة دائماً، فلا يُكشف وجود البريد من عدمه.

## 5. التدويل

- `next-intl` للترجمات فقط، مع `createNextIntlPlugin("./src/i18n/request.ts")`.
- `next/root-params` لجلب اللغة داخل `src/i18n/request.ts` (بدون middleware خاص
  بـ next-intl).
- كل المسارات تحت `/{locale}`، واللغة الافتراضية `ar`.
- `LOCALE_COOKIE_NAME = NEXT_LOCALE` يُضبط عبر Server Action فقط.
- `dir` و`lang` يُضبطان على `<html>` من `localeDirection`.
- رسائل التحقق (zod) تُعاد كمفاتيح وتُترجم في الواجهة، لا نصوص إنجليزية ثابتة.
- الخطوط: Cairo للعربية وInter للاتينية، مستضافة ذاتياً في `public/fonts`
  (لا اتصال بـ Google Fonts وقت البناء أو التشغيل).

## 6. التصميم والتخزين المؤقت

- Next.js 16.4.6 مع `cacheComponents` و`partialPrefetching`.
- `instant = false` على `(app)/layout.tsx` وصفحة لوحة التحكم: المسارات المحمية
  تنتظر قراءة الجلسة بدل توليد هيكل ثابت مضلّل.
- `requireDentist` تستدعي `connection()` قبل قراءة الجلسة لضمان تنفيذها وقت
  الطلب دائماً.
- صفحات المصادقة (الدخول، الاستعادة، التعيين) تُبنى كـ Partial Prerender لأن
  الدخول يقرأ `searchParams` الخاصة بسبب الحساب الموقوف.
- واجهة التطبيق (AppShell) مكوّن عميل للتفاعل (القائمة الجانبية/قائمة الملف)،
  لكن بيانات المستخدم تأتي من الخادم فقط.
- لا تُخزَّن أي بيانات جلسة أو بيانات مرضى في أي طبقة تخزين مؤقت حالياً.

## 7. الأمان

- لا وجود لمفتاح `service_role` في التطبيق، ولا في `.env.local`.
- RLS في قاعدة البيانات هو خط الدفاع الأخير؛ التطبيق لا يعطّله أبداً.
- لا يُستخدم معرّف مستخدم قادم من العميل في أي قرار صلاحية.
- كل الاستعلامات المستقبلية تمر عبر طبقة Infrastructure فقط.
- لا تُطبع قيم متغيرات البيئة أو المفاتيح في السجلات أو الأخطاء.
- `robots: noindex, nofollow` على كل الصفحات.
- التحقق من المدخلات في الـ Server Action، وليس في المتصفح فقط.
- `src/types/database.ts` يعلن الجداول والعرض والدوال المتحقق منها فقط
  (`clinic_settings`, `clinic_working_hours`, `patients`, `appointments`,
  `services`, `invoices`, `invoice_items`, `payments`, `invoice_balances`,
  `get_dashboard_summary`، وRPCs المواعيد الثلاثة، وRPCs الفواتير التسعة،
  و`record_cash_payment` و`reverse_payment`)، فأي استعلام مخمّن لجدول آخر يفشل
  في TypeScript بدل أن يصل إلى قاعدة البيانات.

## 8. وحدة إعدادات العيادة (المرحلة 2)

### النطاق المنفَّذ

صفحة واحدة محمية: `/{locale}/settings`، تعرض سبعة أقسام داخل نفس هيكل التطبيق:

| القسم | المحتوى | الكتابة |
| --- | --- | --- |
| المعلومات العامة | اسم عربي/إنجليزي، هاتف، بريد، عنوانان | `UPDATE` |
| الشعار | رفع ملف حقيقي إلى حِزمة خاصة ومعاينة برابط موقّع | `storage.upload` + `UPDATE logo_path` |
| اللغة | اللغات المدعومة (قراءة) واللغة الافتراضية | `UPDATE default_language` |
| الدولة والعملة والمنطقة الزمنية | رمز دولة (حرفان)، عملة (ثلاثة)، IANA timezone | `UPDATE` |
| الضريبة | للقراءة فقط: الحالة والنسبة | لا كتابة |
| ترقيم الفواتير | بادئة نصية فقط، بلا أي منطق ترقيم | `UPDATE invoice_prefix` |
| ساعات العمل | فترات متعددة لكل يوم + إضافة/تعديل/حذف | `clinic_working_hours` كامل |

### تدفق القراءة

```
settings/page.tsx (Server Component)
  └─ requireDentist(locale)                     # نفس حماية المرحلة 1
  └─ loadClinicSettingsPageData()               # presentation/server، memoized بـ cache()
       ├─ createClinicSettingsServices()        # عميل SSR مصادَق واحد
       ├─ GetClinicSettingsUseCase              # SELECT id=true، وإن لم يوجد INSERT { id: true }
       ├─ GetWorkingHoursUseCase                # SELECT ثم ترتيب حسب اليوم والفتح
       └─ createSignedUrl(logo_path, 3600)      # رابط مؤقت، لا getPublicUrl
```

أي فشل في القراءة يعرض بطاقة خطأ محلية واحدة، دون طباعة خطأ Supabase الخام.

### تدفق الكتابة

- كل قسم له Server Action مستقل: `updateGeneralSettingsAction`،
  `updateRegionalSettingsAction`، `updateInvoiceSettingsAction`،
  `updateDefaultLanguageAction`، `uploadClinicLogoAction`،
  `saveWorkingHourAction`، `deleteWorkingHourAction`.
- كل Action يتحقق من الجلسة مجدداً عبر `requireDentist`، ثم ينادي حالة استخدام،
  ثم `revalidatePath`. المكوّنات لا تستدعي Supabase إطلاقاً.
- التحقق المزدوج: مخطط `zod` في Application + قيود القاعدة. أخطاء zod تُعاد
  كمفاتيح حقول وتُترجم بجانب كل حقل، وأخطاء القاعدة كأكواد فقط.
- اللغة الافتراضية: تُحفظ في القاعدة، ويُضبط كوكي `NEXT_LOCALE` بنفس نمط
  `setLocaleAction`، ثم تحويل إلى نفس المسار باللغة الجديدة (مع الحفاظ على
  الاتجاه RTL/LTR). لا تتغير اللغة الحالية قبل الضغط على الحفظ.

### الشعار: تسلسل آمن للاستبدال

1. تحقق من الحجم (≤ 5MB) والنوع الحقيقي من بايتات الملف (JPEG/PNG/WEBP)، لا من
   `file.type` وحده.
2. `upload` إلى `clinic-assets` بمسار فريد `clinic/logo/{uuid}.{ext}`.
3. `UPDATE clinic_settings.logo_path` إلى المسار الجديد.
4. إن فشل التحديث: حذف الملف الجديد (تنظيف) وإعادة خطأ.
5. بعد نجاح التحديث: حذف الملف القديم، وفشل الحذف يُسجّل ولا يُفشل العملية.

الحِزمة خاصة، والمعاينة عبر رابط موقّع صالح ساعة واحدة. `next.config.ts` يرفع
`serverActions.bodySizeLimit` إلى `6mb` لاستيعاب حد 5MB مع حمولة multipart.

### ساعات العمل

- الجدول `clinic_working_hours` فقط: `id`, `weekday` (0=الأحد…6=السبت),
  `opens_at`, `closes_at`, `created_at`. لا `is_closed` ولا `updated_at`، وفترات
  نفس اليوم فقط بلا فترات ليلية.
- التحقق في التطبيق: وقت `HH:mm` صالح، و`closes_at > opens_at`، وكشف تعارض
  مبدئي داخل نفس اليوم لرسالة أوضح. **المشغّل في القاعدة يبقى المرجع النهائي**،
  وأي رفض منه يُترجم إلى `overlap` ورسالة محلية.
- الأوقات تُحوَّل إلى `HH:mm:00` عند الكتابة وتُقص إلى `HH:mm` عند القراءة.
- تحذير ظاهر عندما تكون المنطقة الزمنية غير محددة.

### أخطاء المجال

`ClinicDataError` بأكواد محدودة: `not_found`, `conflict`, `overlap`, `permission`,
`network`, `storage_failed`, `unexpected`. تُترجم في الواجهة، ولا يُعاد أي نص
خطأ من Supabase إلى المتصفح. السجلات تكتفي باسم العملية ورمز الخطأ.

## 9. لوحة التحكم (المرحلة 3)

### النطاق المنفَّذ

صفحة واحدة محمية في اللغتين: `/{locale}/dashboard`. تعرض سبع بطاقات KPI، ونظرة
مالية، ومواعيد اليوم، والمواعيد القادمة، وأحدث الفواتير. كل البيانات حقيقية من
Supabase؛ لا بيانات وهمية ولا اتجاهات أو نسب مصطنعة، ولا زر إنشاء أو تعديل.

### تدفق القراءة

```
dashboard/page.tsx (Server Component، instant = false)
  └─ requireDentist(locale)                    # نفس حماية المرحلة 1
  └─ loadDashboardPageData()                   # presentation/server، لكل طلب
       ├─ createClinicSettingsServices()       # عميل SSR مصادَق
       ├─ GetClinicSettingsSnapshotUseCase     # SELECT فقط، لا INSERT
       │    └─ لا صف / time_zone ناقصة أو غير صالحة → حالة إعداد (بلا RPC)
       ├─ GetDashboardUseCase({ timeZone, currencyCode })
       │    ├─ getSummary()                    # RPC get_dashboard_summary()
       │    ├─ listDayAppointments(as_of…, 50)
       │    ├─ listUpcomingAppointments(as_of, 5)
       │    ├─ listRecentInvoices(5)
       │    └─ findPatientsByIds(ids)          # استعلام واحد مجمّع
       └─ التحقق من العملة عبر Intl
```

### قرارات جوهرية

1. **الـ RPC مرجع الحساب الوحيد.** `get_dashboard_summary()` تحسب اليوم والشهر
   والإيراد والمستحقات بحدود المنطقة الزمنية للعيادة. JavaScript ينسّق الأرقام
   فقط، ولا يجمع مبالغ ولا يحسب مستحقات.
2. **التحقق من المنطقة الزمنية قبل أي نداء.** غياب `time_zone` أو عدم صلاحيتها
   (`Intl.DateTimeFormat` يرفض) يمنع الـ RPC والقراءات كلها ويعرض بطاقة إعداد
   مع رابط إلى إعدادات العيادة. لا تُستخدم UTC كبديل ولا تُخمَّن.
3. **حدود اليوم من `as_of`.** الـ RPC يعيد اللحظة التي حسب بها؛ تُستخدم لاشتقاق
   بداية اليوم ونهايته بتوقيت العيادة، فيتطابق عدّاد اليوم مع قائمة اليوم حتى
   عند تغيّر اليوم أثناء الطلب.
4. **العملة لا تُخترع.** غياب `currency_code` أو عدم صلاحيته عبر
   `Intl.supportedValuesOf("currency")` يعرض `—` مع تنبيه إعداد محلي، والتنسيق
   بـ `Intl.NumberFormat` عند الصلاحية.
5. **الفواتير من `invoice_balances` بعد التحقق.** ثبت أن
   `reloptions = security_invoker=true`، فالعرض يخضع لـ RLS الجدول الأساسي.
   `remaining_balance` و`payment_status` يعودان من القاعدة كما هما.
6. **بلا ربط مضمّن مخمّن.** لا توجد علاقة أجنبية متحققة تُستخدم في PostgREST،
   لذلك تُقرأ أسماء المرضى باستعلام `.in("id", ids)` منفصل ومحدود.
7. **بلا تخزين مؤقت.** لا `use cache` ولا `unstable_cache`؛ كل تحميل يقرأ بيانات
   الطلب. زر التحديث يستدعي `router.refresh()` داخل `useTransition`.
8. **حالات صريحة.** `ready` / `timezone_required` / `error`، ولكل حالة رسالة
   محلية. أخطاء Supabase تُترجم إلى `permission` / `network` /
   `invalid_response` / `timezone_required`، ولا يُعاد أي نص خام إلى المتصفح.

### حالات الاستخدام والمستودع

- `GetDashboardUseCase` يعتمد على عقد `DashboardRepository` فقط، ويستقبل
  `timeZone` و`currencyCode` كمدخلات (لا يقرأ الإعدادات بنفسه).
- `GetClinicSettingsSnapshotUseCase` قراءة فقط، ولا تُنشئ صف الإعدادات؛ صفحة
  قراءة لا تكتب.
- `SupabaseDashboardRepository` هو المكان الوحيد الذي يعرف أسماء الجداول
  والأعمدة، ويترجم أخطاء PostgREST.

## 10. وحدة المرضى (المرحلة 4)

### النطاق المنفَّذ

أربعة مسارات محمية في اللغتين: `/{locale}/patients`، `/new`، `/[id]`،
`/[id]/edit`. القائمة تعرض النشطين افتراضياً مع فلتر مؤرشف، وبحثاً وترقيماً من
الخادم. الأرشفة هي عملية الإزالة الوحيدة. لا خدمات ولا مواعيد قابلة للكتابة ولا
فواتير ولا مدفوعات ولا تقارير ولا سجل نشاط.

### تدفق القراءة

```
patients/page.tsx (Server Component، instant = false)
  └─ requireDentist(locale)
  └─ parsePatientListParams(searchParams)      # status/page/q
  └─ loadPatientsListPageData(...)             # presentation/server، لكل طلب
       ├─ ListPatientsUseCase                  # بحث مُنظَّف + ترقيم مقيَّد
       │    └─ PatientRepository.list()        # .range + count: exact + ilike
       ├─ countActive()                        # عدّ الرؤوس للنشطين
       └─ createSignedUrls(photoPaths)         # دفعة واحدة للصور

patients/[id]/page.tsx
  └─ loadPatientDetailsPageData(id)
       ├─ GetPatientByIdUseCase
       ├─ GetPatientAppointmentHistoryUseCase  # قراءة فقط، حدّ 50
       ├─ GetPatientInvoiceHistoryUseCase      # قراءة فقط، حدّ 50
       ├─ GetClinicSettingsSnapshotUseCase     # توقيت العرض، بلا كتابة
       └─ CreatePatientPhotoSignedUrlUseCase   # رابط موقّع عند وجود صورة
```

### قرارات جوهرية

1. **الأرشفة بدل الحذف.** `archived_at` هو آلية الإزالة الوحيدة؛ لا يوجد أي
   `DELETE` لصف مريض. الأرشفة لا تمس الصورة ولا المواعيد ولا الفواتير ولا
   المدفوعات، والاستعادة تمسح `archived_at` فقط. التعديل وتغيير الصورة مرفوضان
   في حالات الاستخدام عندما يكون المريض مؤرشفاً.
2. **البحث في القاعدة.** الاسم عبر `ilike` والهاتف عبر أرقامه الجزئية، بعد تنظيف
   رموز PostgREST. لا جلب كامل ولا تصفية في JavaScript. الواجهة تؤجل الإدخال
   400ms وتكتب `q`/`status`/`page` في الرابط، وأي بحث جديد يعيد الترقيم للصفحة 1.
3. **ترقيم من الخادم.** 10 صفوف لكل صفحة مع `count: "exact"`، وترتيب ثابت
   (`full_name` ثم `id`). الصفحة الخارجة عن النطاق تُعاد إلى آخر صفحة حقيقية.
4. **التكرار تحذير لا حكم.** يظهر فقط عند تطابق الهاتف بعد تطبيعه (مع تحسين
   الاسم المشابه)، ويشمل المؤرشفين، ولا يمنع الحفظ ولا يدمج ولا يضيف قيداً.
   الهاتف ليس فريداً لأن أفراد الأسرة قد يتشاركونه.
5. **الصور خاصة بالكامل.** الحِزمة `patient-images`، المسار
   `patients/{patient-id}/{uuid}.{jpg|png|webp}`، والنوع يُستنتج من البايتات لا
   من ادعاء العميل، والحد 10MB. لا يُخزَّن إلا `photo_path`، والعرض عبر
   `createSignedUrl` (ساعة) فقط؛ `getPublicUrl` غير مستخدم إطلاقاً.
6. **ترتيب آمن للاستبدال.** رفع الجديد ← حفظ المسار ← حذف الجديد عند فشل الحفظ ←
   حذف القديم بعد نجاح الحفظ فقط. حذف الصورة يمسح المسار أولاً ثم يحذف الكائن؛
   فشل التنظيف يُعرض كتحذير ولا يتراجع عن السجل.
7. **التعديل محدود الأعمدة.** لا يُرسل `id` ولا `created_at` ولا `archived_at`؛
   الحقول غير المعدّلة تبقى كما هي، والقيم الفارغة الاختيارية تصبح `NULL` صراحةً.
8. **تاريخان للقراءة فقط من أعمدة متحققة.** المواعيد من `appointments`
   (`start_at`, `end_at`, `status`, `reason`)، والفواتير من `invoices`
   (`invoice_number`, `issue_date`, `status`, `total_amount`, `currency_code`).
   لا ربط PostgREST مضمّن مخمّن، والحد 50 لكل سجل.
9. **بلا PII في الروابط أو السجلات.** معرّف المريض في المسار هو هدف العملية فقط،
   والهوية تأتي من الجلسة وRLS. سجلات الأخطاء تكتفي برمز العملية ورمز الخطأ.
10. **حدّ جسم الإجراء رُفع إلى 12MB** ليتسع لصور 10MB مع هامش multipart.

## 11. وحدة المواعيد (المرحلة 5)

### النطاق المنفَّذ

أربعة مسارات محمية في اللغتين: `/{locale}/appointments` (يوم/أسبوع/قائمة)،
`/new`، `/[id]`، `/[id]/edit`. الإنشاء والتعديل وتغيير الحالة والإلغاء فقط؛
لا خدمات ولا فواتير ولا مدفوعات ولا تقارير ولا سجل نشاط. كل الكتابات تمر عبر
ثلاث دوال RPC متحققة، ولا يوجد أي `insert`/`update`/`delete` مباشر على
`appointments`.

### تدفق القراءة

```
appointments/page.tsx (Server Component، instant = false)
  └─ requireDentist(locale)
  └─ parseAppointmentListParams(searchParams)   # view/date/status/q/page/from/to
  └─ loadAppointmentsPageData(query)            # presentation/server، cache() لكل طلب
       ├─ GetClinicSettingsSnapshotUseCase      # time_zone فقط، بلا إنشاء صف
       ├─ GetWorkingHoursUseCase                # فترات الأسبوع كاملة
       ├─ اليوم الحالي بتوقيت العيادة (todayDateOnlyInTimeZone)
       ├─ list: ListAppointmentsUseCase          # .range + count: exact
       └─ day/week: GetAppointmentsForRangeUseCase # حدّ أعلى 500

appointments/[id]/page.tsx
  └─ loadAppointmentDetailsPageData(id)         # GetAppointmentUseCase + time_zone
appointments/[id]/edit/page.tsx
  └─ loadAppointmentEditPageData(id)            # الموعد + الساعات + time_zone
```

### تدفق الكتابة

- `createAppointmentAction` / `updateAppointmentAction`: `requireDentist` عبر
  `resolveAppointmentActionLocale`، ثم قراءة `time_zone`، ثم حالة الاستخدام،
  ثم `revalidatePath` للقائمة واللوحة، ثم تحويل إلى صفحة التفاصيل.
- `changeAppointmentStatusAction`: يستدعي حالة استخدام الحالة، ويعيد حالة
  نجاح/خطأ إلى عنصر التحكم دون تحويل.
- `searchAppointmentPatientsAction`: بحث المرضى النشطين فقط (حد 8) لاختيار
  المريض، بلا جلب كامل لجدول المرضى.

### قرارات جوهرية

1. **الكتابة عبر RPC فقط.** `create_appointment`، `update_appointment`،
   `set_appointment_status` هي الطرق الوحيدة للكتابة، بتواقيعها المتحققة.
   لا `service_role`، ولا SQL جديد، ولا تعديل مخطط أو RLS أو سياسات.
2. **وقت العيادة هو مرجع التحويل.** تُخزَّن المواعيد كلحظات UTC، ويُطبَّق
   `time_zone` عند إدخال/عرض الوقت المحلي فقط. غياب المنطقة أو عدم صلاحيتها
   حالة خطأ صريحة (`time_zone_missing`)، ولا تُستخدم UTC كبديل.
3. **DST بلا إزاحة صامتة.** `getClinicLocalInstant` يعيد `null` لوقت محلي غير
   موجود (فجوة التقديم)، فتظهر `invalid_local_time` بدل تحويل صامت. الوقت
   المتكرر في الإرجاع يُحل إلى أول occurrence.
4. **تحقق مزدوج قبل الـ RPC.** مخطط `zod` للحقول، ثم `resolveAppointmentSlot`
   الذي يحوّل التاريخ/الوقت إلى لحظات ويتحقق من أن الموعد بكامله يقع داخل فترة
   عمل واحدة ليومه. اليوم بلا فترات مغلق. فحص التعارض استشاري مبكر، وقيد
   `appointments_no_overlap` في القاعدة يبقى المرجع النهائي.
5. **الحالات وفق الـ RPC حصراً.** المسموح من `scheduled`/`confirmed` هو
   `confirmed` أو `completed` أو `cancelled` أو `no_show`؛ الحالة نفسها عملية
   لا أثر لها؛ الحالات النهائية لا تُعدَّل ولا تنتقل. لا يُعرض زر «العودة إلى
   scheduled» لأن الـ RPC لا يدعمها.
6. **الإلغاء ليس حذفاً.** يتم عبر `set_appointment_status` بسبب اختياري، ويُخزَّن
   في `cancellation_reason` عند الإلغاء فقط، مع تأكيد صريح في الواجهة.
7. **تقويم بلا إنشاء تلقائي.** عرض اليوم يعرض المواعيد والفترات المتاحة بخطوة
   30 دقيقة، وعرض الأسبوع ملخص سبعة أيام مع شارة «مغلق». الضغط على فترة متاحة
   ينقل إلى `/new` بقيم مسبقة فقط؛ لا يُنشأ موعد بالنقر.
8. **قائمة من الخادم.** 10 صفوف لكل صفحة، وفلترة بنطاق تاريخ (حدود اليوم بتوقيت
   العيادة)، وحالة، وبحث مريض. البحث يُحل إلى معرّفات مرضى باستعلام منفصل ثم
   `.in("patient_id", ids)`؛ لا ربط PostgREST مضمّن مخمّن ولا جلب كامل.
9. **بلا PII في الروابط أو السجلات.** معرّف الموعد في المسار هدف العملية فقط،
   والهوية تأتي من الجلسة وRLS. سجلات الأخطاء تكتفي برمز العملية ورمز الخطأ.
10. **حدّ معروف:** جسم `private.assert_appointment_within_hours` وSQLSTATE
    الخاص به لم يُفحصا. لذلك يمنح التحقق في التطبيق الرسالة الودّية، وأي
    `P0001` من الـ RPC يُترجم إلى `rules_rejected` عام بدل تخمين السبب.

## 12. وحدة الخدمات (المرحلة 6)

### النطاق المنفَّذ

أربعة مسارات محمية في اللغتين: `/{locale}/services`، `/new`، `/[id]`،
`/[id]/edit`. قائمة/بحث/تصفية/ترقيم، إنشاء، تعديل، تفاصيل، وتفعيل/تعطيل.
لا حذف، ولا تصنيفات، ولا صور: كلها غير مدعومة في المخطط المتحقق.

### تدفق القراءة

```
services/page.tsx (Server Component، instant = false)
  └─ requireDentist(locale)
  └─ parseServiceListParams(searchParams)        # q/status/page
  └─ loadServicesListPageData(query)             # presentation/server، cache() لكل طلب
       ├─ ListServicesUseCase                    # .range + count: exact
       ├─ ServiceRepository.countActive          # head request
       └─ GetClinicSettingsSnapshotUseCase       # currency_code + time_zone فقط

services/[id]/page.tsx
  └─ loadServiceDetailsPageData(id)              # GetServiceUseCase + settings
services/[id]/edit/page.tsx
  └─ loadServiceEditPageData(id)                 # Service + currency hint
services/new/page.tsx
  └─ loadServiceFormOptions()                    # currency hint فقط
```

### تدفق الكتابة

- `createServiceAction` / `updateServiceAction`: `requireDentist` عبر
  `resolveServiceActionLocale`، ثم حالة الاستخدام، ثم `revalidatePath`، ثم
  تحويل إلى صفحة التفاصيل.
- `updateServiceAction` يرسل `updated_at` المحمّل مع النموذج، فيمنع الكتابة فوق
  تعديل أحدث ويُعيد `conflict`.
- `setServiceActiveAction`: يبدّل `is_active` فقط، ويعيد حالة نجاح/خطأ إلى عنصر
  التحكم دون تحويل.

### قرارات جوهرية

1. **لا حذف.** `authenticated` يملك `SELECT/INSERT/UPDATE` فقط على `services`،
   و`invoice_items.service_id` مرجع `ON DELETE SET NULL`. لذلك التعطيل هو مسار
   الإزالة الوحيد، ولا يوجد `delete` في العقد ولا في المستودع.
2. **كتابة مباشرة مصرح بها.** لا RPCs للخدمات؛ تُستخدم `INSERT`/`UPDATE` بجلسة
   `authenticated` وRLS `services_dentist_all`، بلا `service_role`.
3. **المال أعداد صحيحة.** السعر يُحفظ في المجال كوحدات صغرى (12550 = 125.50)،
   ويُرسل للقاعدة كنص عشري `"125.50"`، ويُعرض بـ `Intl.NumberFormat` بعملة
   العيادة فقط. لا ضرب/قسمة عائمة في أي حساب مالي.
4. **تزامن تفاؤلي.** `UPDATE` يشترط تطابق `updated_at` المحمّل؛ صفر صفوف يعني
   `conflict` وليس كتابة صامتة.
5. **لا تصنيفات.** لا عمود تصنيف ولا جدول تصنيفات في المخطط المتحقق، فلم تُخترع
   تصنيفات ولم تُبرمج قائمة ثابتة.
6. **لا صور خدمات.** الحِزم الموجودة `clinic-assets` و`patient-images` فقط،
   وليست للخدمات. `image_path` لا يُكتب إطلاقاً، ولا `getPublicUrl`.
7. **قائمة من الخادم.** 10 صفوف، بحث على `name_ar`/`name_en` بعد تنظيف رموز
   PostgREST، وتصفية `is_active`، وترتيب ثابت (`is_active` ثم `name_ar` ثم `id`).
8. **التعطيل لا يغيّر التاريخ المالي.** `invoice_items` يخزّن اسم الخدمة والسعر
   وقت الإصدار، فتعديل الكتالوج لا يمس الفواتير السابقة.
9. **بلا PII في الروابط أو السجلات.** معرّف الخدمة هدف العملية فقط، وسجلات
   الأخطاء تكتفي برمز العملية ورمز الخطأ.

## 13. وحدة الفواتير والمدفوعات (المرحلة 7)

### النطاق المنفَّذ

ستة مسارات محمية في اللغتين: `/{locale}/invoices`، `/new`، `/[id]`،
`/[id]/edit`، `/[id]/print`، و`/{locale}/payments`. قائمة/بحث/تصفية/ترقيم،
مسودة وبنود وخصم، إصدار برقم من القاعدة، تفاصيل، طباعة A4، دفعات نقدية كاملة أو
جزئية، عكس دفعة، إلغاء فاتورة، وسجل فواتير المريض داخل صفحته الحالية. لا بوابات
دفع، ولا بطاقات، ولا تأمين، ولا ضريبة عند تعطيلها، ولا حذف.

### تدفق القراءة

```
invoices/page.tsx (Server Component، instant = false)
  └─ requireDentist(locale)
  └─ parseInvoiceListParams(searchParams)          # status/payment/q/page
  └─ loadInvoicesListPageData(query)                # cache() لكل طلب
       ├─ ListInvoicesUseCase                       # invoice_balances + count
       ├─ patients(id, full_name)                   # دفعة واحدة للأسماء
       └─ GetClinicSettingsSnapshotUseCase          # العملة/المنطقة/الضريبة

invoices/[id]/page.tsx
  └─ loadInvoiceDetailPageData(id)                  # فاتورة + بنود + رصيد + مريض + دفعات
invoices/[id]/edit/page.tsx
  └─ loadInvoiceEditorPageData(id)                  # نفس التفاصيل + خدمات نشطة
invoices/[id]/print/page.tsx  (مجموعة (print))
  └─ requireDentist + loadInvoiceDetailPageData     # بلا AppShell
payments/page.tsx
  └─ loadPaymentsListPageData(query)                # payments + invoices/patients
```

### تدفق الكتابة

- كل إجراء خادم يستدعي `resolveInvoiceActionLocale` التي تستدعي `requireDentist`
  مستقلة، ثم حالة استخدام واحدة، ثم `revalidatePath` للفواتير/الدفعات/المريض/
  لوحة التحكم.
- `createDraftInvoiceAction` و`issueInvoiceAction` ينتهيان بتحويل: الأولى إلى
  محرر المسودة، والثانية إلى صفحة الفاتورة بعد إصدارها.
- الإصدار يعرض شاشة مراجعة وتأكيداً صريحاً قبل `issue_invoice`، والرقم النهائي
  يعود من القاعدة.
- الدفع والإلغاء والعكس تعيد حالة `saved`، فيغلق الحوار `router.refresh()`
  لتحديث الفاتورة والسجل فوراً.
- إعادة تحقق سجل المريض تجلب معرّف المريض بعد الكتابة؛ فشل التخزين المؤقت لا
  يحوّل عملية مالية ناجحة إلى خطأ.

### قرارات جوهرية

1. **RPC فقط للكتابة.** لا `.insert()`/`.update()`/`.delete()` على `invoices`
   أو `invoice_items` أو `payments`؛ العقد نفسه لا يملكها. الجداول تمنح
   `authenticated` قراءة فقط.
2. **القاعدة هي الحكم المالي.** المجموع الفرعي والخصم والضريبة والإجمالي والمدفوع
   والمتبقي وحالة الدفع والترقيم كلها من القاعدة. الواجهة تعرض ولا تحسب.
3. **المال أعداد صحيحة.** كل مبلغ في المجال بوحدات صغرى (`12550` = `125.50`)،
   ويُرسل كنص عشري عند حدود القاعدة فقط، بلا حساب عائم.
4. **الرصيد من العرض المتحقق.** `invoice_balances` يحمل
   `security_invoker=true`، ويُستخدم للقائمة وحالة الدفع والمتبقي، مع بقاء RLS.
5. **لقطات تاريخية.** `invoice_items` يخزّن اسم الخدمة والسعر وقت الإضافة،
   وتعديل كتالوج الخدمات لا يعيد كتابة فاتورة صادرة.
6. **قيود الانتقال في القاعدة.** البنود والخصم للمسودة فقط، الإصدار يتطلب بنداً
   واحداً على الأقل وعملة/منطقة صالحة، الدفع على فاتورة صادرة فقط، الإلغاء يرفض
   الدفعات المسجلة، والعكس يرفض الدفعة المعكوسة.
7. **الضريبة قراءة فقط.** تُقرأ `clinic_settings.tax_enabled`؛ عند تعطيلها لا
   يوجد مسار ضريبي ولا نسبة ثابتة. إن كانت هناك ضريبة مخزنة، تُعرض قيمتها
   التاريخية ولا تُعاد حسابها.
8. **طباعة بلا هيكل تطبيق.** مجموعة `(print)` لا ترث `AppShell`، فتُخفى القوائم
   وأزرار التحكم عند الطباعة، مع RTL/LTR وعملة العيادة وبلا معرّفات قاعدة داخلية.
9. **بلا كتابة حقيقية أثناء التطوير.** كل الفحوص وهمية من جهة القاعدة، ولم
   تُنشأ أي فاتورة أو دفعة حقيقية.

## 14. قرارات مؤجلة بوعي

- لا يوجد `use cache` بعد: بيانات المرضى واللوحة طلبية، ولا شيء قابل للتخزين
  بأمان عبر المستخدمين.
- لا يوجد i18n routing مخصص عبر middleware: اللغة تُحل في `proxy.ts` لتجنّب
  تعقيد تركيب كوكيز Supabase مع middleware آخر.
- الخدمات (كتالوج/مدة/سعر) نُفِّذت في المرحلة 6 بلا تصنيفات وبلا صور؛
  والفواتير والمدفوعات النقدية نُفِّذت في المرحلة 7. التقارير وسجل النشاط لم
  يُنفَّذا بعد. المنفَّذ: إعدادات العيادة (المرحلة 2)، ولوحة تحكم قراءة فقط
  (المرحلة 3)، ووحدة المرضى (المرحلة 4)، والمواعيد (المرحلة 5)، والخدمات
  (المرحلة 6)، والفواتير والمدفوعات (المرحلة 7).
- كتابات المواعيد والفواتير والمدفوعات لم تُختبر بعد بحساب طبيب حقيقي ضد
  Supabase؛ الكود والفحوص البرمجية والمسارات المحمية فقط هي المؤكدة حالياً.
- جدول الملف الشخصي للطبيب ينتظر الفحص؛ الحل الحالي عبر `app_metadata` موثق
  ومؤقت.
