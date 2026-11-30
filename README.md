# عيادة د. حسن — نظام إدارة العيادة

نظام إدارة عيادة أسنان لمستخدم واحد (طبيب واحد، دور واحد)، بواجهة عربية أصيلة
(RTL) وإنجليزية كاملة (LTR).

## التشغيل

```bash
npm install
# انسخ .env.example إلى .env.local واملأ القيم
npm run dev
```

ثم افتح <http://localhost:3000> — سيحوّلك تلقائياً إلى `/ar/login`.

### متغيرات البيئة

| المتغير | الوصف |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | رابط مشروع Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | المفتاح العام (الصيغة الجديدة) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | بديل للمشاريع القديمة (واحد فقط من الاثنين) |
| `NEXT_PUBLIC_APP_URL` | اختياري: أساس رابط الاستعادة (وإلا يُستنتج من الطلب) |
| `AUTHORIZED_DENTIST_ID` | اختياري (خادم فقط): تقييد الدخول بمعرّف حساب واحد |
| `AUTHORIZED_DENTIST_EMAIL` | اختياري (خادم فقط): تقييد الدخول ببريد حساب واحد |

> لا تُضف `SUPABASE_SERVICE_ROLE_KEY` إلى التطبيق. الوصول يُضبط بـ RLS.

بدون قيم Supabase يعمل التطبيق بواجهة كاملة لكنه لا يستطيع تسجيل الدخول، ويظهر
رسالة إعداد واضحة بدل خطأ تقني.

### إعداد الحساب

1. أنشئ حساب الطبيب من لوحة Supabase (`Authentication → Users`).
2. فعّل تأكيد البريد إن كان مطلوباً.
3. لتعطيل حساب مؤقتاً: ضع في `app_metadata` أحد الحقول
   `status` أو `dentist_status` بالقيمة `inactive` (أو `is_active: false`).
4. يُنصح بتعطيل `Allow new users to sign up` لأن النظام لمستخدم واحد.

## المسارات

| المسار | الوصف |
| --- | --- |
| `/{locale}/login` | تسجيل الدخول |
| `/{locale}/forgot-password` | طلب رابط استعادة كلمة المرور |
| `/{locale}/reset-password` | تعيين كلمة مرور جديدة بعد فتح الرابط |
| `/{locale}/dashboard` | لوحة التحكم (محمية) |
| `/{locale}/{appointments,patients,services,invoices,reports,settings}` | صفحات هيكلية «قريباً» (محمية) |
| `/auth/callback` | استقبال روابط Supabase وإتمام الجلسة |

## البنية

كل كود التطبيق داخل `src/`:

```
src/app            صفحات Next.js (App Router)
src/domain         كيانات وقواعد وسياسات نقية
src/application    حالات استخدام وتحقق
src/infrastructure عملاء Supabase وقراءة الإعداد
src/presentation   واجهات، مكوّنات، Server Actions، DAL
src/lib            أدوات مشتركة (cn)
src/types          أنواع قاعدة البيانات المولّدة
```

## الفحوص

```bash
npm run typecheck   # next typegen + tsc --noEmit
npm run lint        # eslint
npm run build       # next build
```

## التوثيق

| الملف | المحتوى |
| --- | --- |
| `docs/AI_PROJECT_CONTEXT.md` | القواعد الملزمة وحالة المشروع |
| `docs/architecture.md` | الطبقات، تدفق الطلب، المصادقة، الأمان |
| `docs/database-schema-map.md` | ما تم التحقق منه من القاعدة وما ينتظره الفحص |
| `docs/implementation-roadmap.md` | المراحل وحالة كل منها |
| `docs/testing-report.md` | نتائج الفحوص الفعلية |
| `docs/sql/00-inspect-schema.sql` | سكربت فحص القاعدة (قراءة فقط) |

## نطاق المرحلة الحالية

المرحلة 1 مكتملة: الأساس، التصميم، التدويل، المصادقة (دخول/خروج/استعادة)،
التحقق من حساب الطبيب، وحماية المسارات. وحدات المرضى والمواعيد والفواتير لم
تبدأ بعد، لأنها تنتظر اعتماد هيكل قاعدة البيانات الحقيقي عبر سكربت الفحص.
