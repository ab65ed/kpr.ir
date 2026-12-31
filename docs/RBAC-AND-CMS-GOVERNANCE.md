# راهنمای ویژه CMS، پنل مدیریت و سیستم کنترل دسترسی پویا (Enterprise RBAC)

این سند مرجع تخصصی معماری، حاکمیت داده، امنیت و راهنمای عملیاتی **سیستم مدیریت محتوا (CMS)**، **پنل ادمین (`/admin`)** و **موتور کنترل دسترسی پویا مبتنی بر نقش (`Enterprise Dynamic RBAC`)** در پورتال رسمی **شرکت پتروپالایش کنگان (KPRC)** است.

---

## ۱. معماری یکپارچه CMS، پنل ادمین و موتور RBAC

در پورتال KPRC یک **منبع حقیقت واحد (`Single Source of Truth`)** برای مجوزها در [`lib/cms/permissions.ts`](../lib/cms/permissions.ts) طراحی شده که هم در لایه سرور (تمام ۲۶ مسیر API) و هم در لایه رابط کاربری پنل مدیریت (`components/admin/*`) به‌صورت یکسان اجرا می‌شود.

```mermaid
flowchart TB
  Req["درخواست کاربر در /admin یا API"] --> Auth["verifySameOrigin() + requireAdmin()<br/>(lib/cms/auth.ts)"]
  Auth --> Sess[("admin_sessions<br/>(SHA-256 Token · 12h)")]
  Sess --> User[("admin_users<br/>(is_active = 1)")]
  User --> Role[("admin_roles<br/>(permissions_json زنده)")]
  Role --> Eval["ارزیاب مجوزها<br/>(lib/cms/permissions.ts)"]

  Eval -->|عدم احراز هویت| R401["HTTP 401 Unauthorized"]
  Eval -->|مجوز ناکافی / CSRF| R403["HTTP 403 Forbidden"]
  Eval -->|تعارض همزمانی| R409["HTTP 409 Conflict"]
  Eval -->|مجاز| Handler["اجرای عملیات CMS / CRM / Settings / Uploads"]

  Handler --> DB[("SQLite WAL (10 جدول)<br/>content_items · site_settings · form_submissions · submission_attachments · rate_limits")]
  Handler --> Files[("data/uploads/ (عمومی)<br/>data/private-uploads/ (محرمانه CRM)")]
  Handler --> Audit[("audit_logs<br/>۲۱ نوع رویداد + IP")]
```

### ویژگی کلیدی: اعمال آنی بدون کش منسوخ (Zero-Stale Permissions)
در هر درخواست به `/admin` یا `/api/admin/*`، مجوزهای نقش کاربر به‌صورت زنده از جدول `admin_roles` خوانده و نرمال‌سازی می‌شوند. بنابراین به محض آنکه مدیر ارشد در بخش **«نقش‌ها و سطوح دسترسی»** مجوز اسلایدر یا خبر را به نقشی اضافه یا از آن سلب کند، تغییر **در همان لحظه** برای تمامی کاربرانِ دارای آن نقش اعمال می‌شود — بدون نیاز به خروج و ورود مجدد.

---

## ۲. ساختار دیتابیس و مدل مجوزها (`RolePermissions`)

هسته CMS و حاکمیت دسترسی روی **۱۰ جدول** در `data/kprc-cms.sqlite` ([`lib/cms/db.ts`](../lib/cms/db.ts)، قابل پیکربندی با `KPRC_DATA_DIR`) ذخیره می‌شود؛ جدول‌های کلیدی امنیت، RBAC و کنترل نرخ عبارت‌اند از:

| جدول | نقش در معماری RBAC و CMS |
|---|---|
| `admin_roles` | نگهداری ۵ نقش سیستمی و نقش‌های سفارشی نامحدود (`slug`، `name`، `description`، `is_system`، `permissions_json`) |
| `admin_users` | کاربران پنل مدیریت با هش `scrypt`، شناسه نقش (`role` ← `admin_roles.slug`) و وضعیت `is_active` |
| `admin_sessions` | نشست‌های سرورساید (هش `SHA-256` توکن ۳۲ بایتی + انقضای ۱۲ ساعته؛ ابطال خودکار با غیرفعال‌سازی، تغییر رمز یا بازنشانی رمز) |
| `submission_attachments` | نگاشت دقیق و رابطه‌ای (`FOREIGN KEY ... ON DELETE CASCADE`) فایل‌های محرمانه به فرم مالک برای بررسی RBAC و پاک‌سازی امن |
| `rate_limits` | نگهداری پایدار شمارنده‌های محدودیت نرخ ورود، ارسال فرم و تغییر رمز روی SQLite |
| `audit_logs` | تاریخچه ممیزی **append-only در سطح API اپلیکیشن** شامل کاربر، عملیات، موجودیت، شرح فارسی، نشانی `ip` و زمان دقیق *(بدون قابلیت ویرایش/حذف از API؛ دسترسی مستقیم به فایل SQLite در اختیار مدیر سیستم سرور است)* |

### ساختار JSON ماتریس مجوزها (`permissions_json`)

هر نقش دقیقاً ۴۲+ قابلیت مستقل را در ۵ لایه مشخص می‌کند:

```json
{
  "isSuperAdmin": false,
  "collections": {
    "banners": "manage",
    "events": "view",
    "announcements": "manage",
    "auctions": "none"
  },
  "settings": {
    "page_headers": "view",
    "nav": "none",
    "footer": "none"
  },
  "submissions": {
    "resume": "none",
    "auction_bid": "none"
  },
  "media": "upload",
  "trash": "restore",
  "audit": false,
  "manageUsers": false,
  "manageRoles": false
}
```

---

## ۳. سطوح دسترسی و رفتار دقیق در سرور و رابط کاربری

### الف) کلکسیون‌های محتوایی (۲۳ بخش)، تنظیمات (۹ بخش) و فرم‌های CRM (۵ فرم)

| سطح (`AccessLevel`) | عنوان در پنل | رفتار در APIهای سرور | رفتار در رابط کاربری `/admin` |
|---|---|---|---|
| `none` | **عدم دسترسی** | رد تمام متدها (`GET` / `POST` / `PATCH` / `PUT` / `DELETE`) با `403` و حذف از آمار `overview` | بخش به‌کلی در سایدبار، کارت‌های KPI و نمای کلی **مخفی** می‌شود |
| `view` | **فقط مشاهده** | مجوز `GET` (`200`)؛ رد هرگونه تغییر (`POST` / `PATCH` / `PUT` / `DELETE`) با `403` | نمایش در سایدبار؛ مخفی‌سازی دکمه‌های «افزودن»، «ویرایش»، «حذف» و نمایش نشان **«فقط مشاهده»** |
| `manage` | **مدیریت کامل** | مجوز کامل `GET` / `POST` / `PATCH` / `PUT` / `DELETE` (`200` / `201`) + کنترل تعارض همزمانی `409 Conflict` | فعال بودن کامل CRUD، تغییر وضعیت فرم‌ها، ذخیره تنظیمات و عملیات حذف نرم |

### ب) قابلیت‌های سیستمی و حاکمیتی

| قابلیت | سطوح مجاز | توضیح دقیق عملکرد |
|---|---|---|
| **کتابخانه رسانه عمومی (`media`)** | `none` · `view` · `upload` · `manage` | `view`: مشاهده لیست (با صفحه‌بندی) و کپی لینک · `upload`: مشاهده + آپلود فایل · `manage`: مشاهده + آپلود + حذف فایل از دیسک |
| **سطل زباله (`trash`)** | `none` · `view` · `restore` · `purge` | همیشه محدود به کلکسیون‌هایی است که کاربر مجوز آن را دارد؛ `purge` صرفاً روی آیتم‌های حذف نرم‌شده (`deleted_at IS NOT NULL`) مجاز است |
| **گزارش ممیزی (`audit`)** | `false` / `true` | مشاهده و فیلتر کردن تاریخچه **۲۱ نوع رویداد** (همراه با صفحه‌بندی و نشانی `ip`) در `GET /api/admin/audit` |
| **مدیریت کاربران (`manageUsers`)** | `false` / `true` | ایجاد، ویرایش، تغییر نقش، **بازنشانی رمز عبور با ابطال نشست‌ها**، فعال/غیرفعال‌سازی و حذف کاربران **در سقف دسترسی‌های خودِ عامل (`exceedsActorPermissions`)** |
| **مدیریت نقش‌ها (`manageRoles`)** | `false` / `true` | تعریف نقش سفارشی جدید، ویرایش و حذف نقش‌های سفارشیِ پایین‌تر از سقف دسترسی خودِ عامل (ویرایش نقش‌های سیستمی، نقش خودِ شخص و نقش‌های `isSuperAdmin` فقط توسط مدیر ارشد مجاز است) |

---

## ۴. دامنه کامل بخش‌های قابل تفکیک در ماتریس RBAC

مدیر ارشد برای هر نقش می‌تواند دسترسی تک‌تک بخش‌های زیر را به‌صورت مستقل تعیین کند:

1. **محتوای اصلی سایت (۱۱ کلکسیون):**
   `events` (اخبار و رویدادها)، `banners` (اسلایدر اصلی و بنرها)، `announcements` (اطلاعیه‌های سازمانی)، `auctions` (مناقصات و مزایدات)، `media` (گالری تصاویر)، `honors` (افتخارات و تندیس‌ها)، `certificates` (گواهینامه‌ها و جوایز)، `phases` (فازهای عملیاتی)، `e_services` (خدمات الکترونیک)، `social` (مسئولیت اجتماعی)، `jobs` (فرصت‌های شغلی).
2. **بخش‌های صفحه اصلی (۵ کلکسیون):**
   `systems` (سامانه‌ها)، `work_cards` (خدمات کارکنان)، `value_cards` (کارت‌های ارزش)، `counters` (شمارنده‌های آماری)، `story_branches` (شاخه‌های «به روایت اعداد»).
3. **محتوای صفحات سازمانی (۷ کلکسیون):**
   `intro_phases`، `intro_milestones`، `intro_identity`، `routing_pillars`، `routing_values`، `ceo_pillars`، `job_benefits`.
4. **تنظیمات سراسری سایت (۹ بخش):**
   `nav` (منوی هدر)، `footer` (فوتر و لینک‌ها)، `page_headers` (تیترها و بنرهای صفحات)، `contact` (اطلاعات تماس و نقشه)، `manager_note` (پیام مدیرعامل)، `introduce_overview` (معرفی)، `routing_overview` (چشم‌انداز و مأموریت)، `social_framework` (نظام‌نامه CSR)، `jobs_intro` (سرآغاز فرصت‌های شغلی).
5. **صندوق فرم‌های دریافتی مخاطبان CRM و فایل‌های خصوصی (۵ فرم):**
   `contact` (تماس با ما)، `survey` (نظرسنجی)، `resume` (رزومه)، `invite_company` (دعوت از شرکت‌ها)، `auction_bid` (فیش مناقصه و مزایده).

---

## ۵. راهنمای عملی مدیر کل: تعریف نقش جدید و انتساب به کاربر

### گام ۱: تعریف نقش سفارشی در «نقش‌ها و سطوح دسترسی»
1. با حساب مدیر ارشد وارد `/admin` شده و از منوی **«حاکمیت و سیستم»** بخش **«نقش‌ها و سطوح دسترسی»** (`RolesPanel`) را باز کنید.
2. روی **«نقش جدید»** کلیک کنید (یا یکی از نقش‌های موجود را انتخاب کرده و روی **«کپی نقش»** بزنید).
3. **نام فارسی نقش** (مثلاً `مسئول اسلایدرها و ویترین خانه`)، **شناسه یکتای انگلیسی** (مثلاً `sliders_manager`) و توضیحات مسئولیت را وارد کنید.
4. در صورت تمایل یکی از **الگوهای سریع** را انتخاب کرده و سپس سطح هر بخش را دقیقاً روی `عدم دسترسی`، `مشاهده` یا `مدیریت کامل` تنظیم کنید.
5. روی **«ایجاد نقش»** کلیک کنید؛ نقش جدید بلافاصله در دیتابیس ذخیره و در گزارش ممیزی ثبت می‌شود.

### گام ۲: ایجاد یا تغییر نقش کاربر در «کاربران سامانه»
1. وارد بخش **«کاربران سامانه»** (`UsersPanel`) شوید (نقش پیش‌فرض برای کاربر جدید بر اساس اصل کم‌ترین دسترسی روی **«ناظر (`viewer`)»** تنظیم شده است).
2. هنگام ایجاد کاربر جدید یا در جدول کاربران، نقش مجاز در سقف سطح دسترسی خودتان را انتخاب کنید. در صورت نیاز به بازنشانی رمز عبور یک کاربر، دکمه **«بازنشانی رمز»** تمام نشست‌های فعال او را نیز فوراً باطل می‌کند.

---

## ۶. الگوهای پیشنهادی سازمانی (Enterprise Role Playbooks)

| نام نقش پیشنهادی | شناسه (`slug`) | مجوزهای پیشنهادی در ماتریس | کاربرد در سازمان |
|---|---|---|---|
| **مسئول اسلایدرها و ویترین خانه** | `sliders_manager` | `banners: manage`، `systems/counters/value_cards: manage`، `media: upload`، بقیه `none` | به‌روزرسانی اسلایدر صفحه اصلی و بنرها بدون دسترسی به اخبار، مناقصات یا تنظیمات |
| **سردبیر اخبار و روابط عمومی** | `pr_news_editor` | `events: manage`، `announcements: manage`، `media (گالری): manage`، `banners: view`، `media (کتابخانه): upload`، `trash: restore` | انتشار اخبار و گالری تصاویر با امکان بازیابی آیتم‌های حذف‌شده خود |
| **کارشناس تدارکات و پیمان‌ها** | `procurement_spec` | `auctions: manage`، `submissions.auction_bid: manage`، `submissions.invite_company: manage`، `media: upload` | انتشار مناقصات و دانلود امن فیش‌های واریزی و روزنامه‌های رسمی |
| **کارشناس جذب و استخدام** | `hr_recruiter` | `jobs: manage`، `job_benefits: manage`، `settings.jobs_intro: manage`، `submissions.resume: manage` | انتشار آگهی استخدام و بررسی/دانلود رزومه‌های محرمانه متقاضیان |
| **ممیز و حسابرس داخلی** | `internal_auditor` | تمام کلکسیون‌ها، تنظیمات و فرم‌ها `view`، `media: view`، `trash: view`، `audit: true` | نظارت کامل بر محتوا و تاریخچه عملیات بدون هیچ‌گونه امکان ویرایش یا حذف |

---

## ۷. مکانیزم‌های حفاظتی و امنیت چندلایه (Security Guardrails)

1. **قفل تغییرناپذیر مدیر ارشد (`admin`) و محافظت از آخرین مدیر کل فعال:**
   نقش سیستمی `admin` غیرقابل تغییر و غیرقابل حذف است؛ علاوه بر آن، سیستم هم در تغییر/حذف کاربران و هم در تنزل نقش‌های `isSuperAdmin` سفارشی تضمین می‌کند حداقل یک مدیر کل فعال باقی بماند (`countActiveSuperAdmins`).
2. **جلوگیری یکپارچه از ارتقای دسترسی (`Privilege Escalation Guard`):**
   تابع مشترک `exceedsActorPermissions` در [`lib/cms/permissions.ts`](../lib/cms/permissions.ts) روی **تمام** عملیات `createRole`، `updateRole`، `deleteRole`، `createAdminUser`، `updateAdminUser` و `deleteAdminUser` اجرا می‌شود و در رابط کاربری `UsersPanel` نیز نقش‌های غیرمجاز را فیلتر می‌کند.
3. **مرزبندی دقیق `manageRoles`:**
   کاربران غیر مدیر کل حتی با داشتن `manageRoles` نمی‌توانند نقش‌های سیستمی (`isSystem`)، نقش فعلی خودشان، یا نقش‌های `isSuperAdmin` را ویرایش یا حذف کنند.
4. **محافظت در برابر CSRF و کش مرورگر:**
   تابع `verifySameOrigin` روی تمام مسیرهای تغییردهنده ادمین و احراز هویت، هدرهای `Origin` و `Sec-Fetch-Site` را بررسی می‌کند و هدر `Cache-Control: private, no-store` روی تمام `/api/admin/*` و `/api/auth/*` تنظیم شده است.
5. **ابطال نشست‌ها، سیاست رمز عبور و مدیریت فایل Bootstrap:**
   رمزها در بازه `8..128` کاراکتر اعتبارسنجی می‌شوند. تغییر رمز توسط خود کاربر سایر نشست‌های او را باطل کرده و `data/.admin-bootstrap.txt` (ایجادشده با مجوز `0o600`) را حذف می‌کند. بازنشانی رمز توسط مدیر نیز تمام نشست‌های آن کاربر را باطل می‌کند.
6. **ایزوله‌سازی فایل‌های محرمانه CRM + بررسی Magic Bytes:**
   - تمام پیوست‌های فرم‌های عمومی پس از بررسی Allowlist فیلدها، محدودیت تعداد (۳ فایل) و حجم تجمیعی (`20 MB`)، پسوند مجاز (بدون `SVG`) و امضای باینری فایل، در `data/private-uploads/` ذخیره شده و در جدول `submission_attachments` ثبت می‌شوند.
   - حذف فرم تنها فایل‌های ثبت‌شده در `submission_attachments` (یا `attachment_path` قدیمی) را حذف می‌کند و هرگز URLهای ارسالی از سمت کلاینت (`payload.attachments`) را مبنای حذف قرار نمی‌دهد.
   - دانلود پیوست از [`GET /api/admin/submissions/file/[name]`](../app/api/admin/submissions/file/%5Bname%5D/route.ts) با احراز هویت، تطبیق RBAC نوع فرم و ثبت `SUBMISSION_FILE_DOWNLOAD` در `audit_logs` انجام می‌شود.
7. **اعتبارسنجی سمت سرور، قفل خوش‌بینانه (`409 Conflict`) و محافظت سطل زباله:**
   - تمام ورودی‌های ایجاد/ویرایش آیتم‌ها و تنظیمات از [`lib/cms/validation.ts`](../lib/cms/validation.ts) عبور می‌کنند (رد URLهای ناامن مثل `javascript:`، `status` نامعتبر، `priority` غیرعددی و `createdAt: null`).
   - ارسال `expectedUpdatedAt` روی `PATCH` آیتم‌ها و `PUT` تنظیمات در صورت تغییر همزمان پاسخ `409 Conflict` برمی‌گرداند.
   - حذف دائم (`purgeItem`) صرفاً روی رکوردهای داخل سطل زباله (`deleted_at IS NOT NULL`) مجاز است.

---

## ۸. مرجع کامل ۲۱ رویداد گزارش ممیزی (`audit_logs`)

| کد عملیات (`action`) | عنوان فارسی | توضیح |
|---|---|---|
| `ITEM_CREATE` | ایجاد آیتم | ثبت رکورد جدید در یکی از ۲۳ کلکسیون (+ IP) |
| `ITEM_UPDATE` | ویرایش آیتم | تغییر فیلدها، وضعیت یا ترتیب رکورد (+ IP) |
| `ITEM_TRASH` | انتقال به سطل زباله | حذف نرم (`deleted_at`) رکورد (+ IP) |
| `ITEM_RESTORE` | بازیابی از سطل زباله | بازگرداندن رکورد حذف‌شده به کلکسیون (+ IP) |
| `ITEM_PURGE` | حذف دائم | حذف غیرقابل بازگشت رکورد از سطل زباله (+ IP) |
| `SETTING_UPDATE` | تغییر تنظیمات | ذخیره یکی از ۹ بخش تنظیمات سراسری سایت (+ IP) |
| `SUBMISSION_STATUS` | تغییر وضعیت فرم | جابه‌جایی فرم CRM بین `NEW` / `REVIEWED` / `ARCHIVED` (+ IP) |
| `SUBMISSION_DELETE` | حذف فرم | حذف رکورد فرم و پاک‌سازی پیوست‌های تأییدشده از دیسک (+ IP) |
| `SUBMISSION_FILE_DOWNLOAD` | دانلود پیوست فرم | دانلود فایل خصوصی از `data/private-uploads/` (+ IP) |
| `UPLOAD_CREATE` | آپلود فایل | بارگذاری فایل جدید در کتابخانه رسانه عمومی (+ IP) |
| `UPLOAD_DELETE` | حذف فایل | حذف فایل از `data/uploads/` و جدول `uploads` (+ IP) |
| `USER_CREATE` | ایجاد کاربر | ساخت حساب کاربری جدید و انتساب نقش (+ IP) |
| `USER_UPDATE` | ویرایش کاربر | تغییر نقش، نام نمایشی، فعال/غیرفعال‌سازی یا بازنشانی رمز (+ IP) |
| `USER_DELETE` | حذف کاربر | حذف دائم حساب کاربری (+ IP) |
| `ROLE_CREATE` | تعریف نقش جدید | ایجاد نقش سفارشی جدید همراه با ماتریس دسترسی (+ IP) |
| `ROLE_UPDATE` | تغییر سطوح دسترسی نقش | به‌روزرسانی ماتریس دسترسی همراه با خلاصه تغییرات (`diffSummary`) یا بازنشانی پیش‌فرض (+ IP) |
| `ROLE_DELETE` | حذف نقش سفارشی | حذف نقش سفارشی بلااستفاده (+ IP) |
| `AUTH_LOGIN_SUCCESS` | ورود موفق | ثبت ورود موفق کاربر به پنل مدیریت (+ IP) |
| `AUTH_LOGIN_FAILED` | ورود ناموفق | ثبت تلاش ناموفق ورود (+ IP) |
| `AUTH_LOGOUT` | خروج از سامانه | ثبت خروج کاربر و ابطال نشست (+ IP) |
| `AUTH_PASSWORD_CHANGE` | تغییر رمز عبور | تغییر رمز عبور کاربر و ابطال سایر نشست‌های فعال (+ IP) |

*(خطاهای نوشتن ممیزی با برچسب `[KPRC_AUDIT_ERROR]` در لاگ سرور ثبت می‌شوند و به‌صورت بی‌صدا بلعیده نمی‌شوند.)*

---

## ۹. موارد خارج از دامنه فعلی (Non-Goals)

مطابق اصل **Ponytail Ultra & YAGNI**، قابلیت‌های زیر فعلاً در دامنه این محصول قرار ندارند و در صورت نیاز تجاری آینده به‌عنوان فاز مستقل طراحی می‌شوند:
- گردش کار پیش‌نویس / پیش‌نمایش / نسخه‌بندی محتوا (`Draft / Preview / Versioning`)
- احراز هویت دو مرحله‌ای (`MFA`) یا اتصال به `SSO / OIDC / LDAP` سازمانی
- موتور گردش کار چندمرحله‌ای (`CRM Workflow / Assignment / SLA`)
- مقیاس‌پذیری افقی چندنودی (`Horizontal Multi-Node` — نیازمند انتقال SQLite و فایل‌ها به PostgreSQL / Redis / S3)

---

## ۱۰. نقشه فایل‌های مرتبط در کدبیس

| فایل | مسئولیت |
|---|---|
| [`lib/cms/permissions.ts`](../lib/cms/permissions.ts) | تایپ‌ها، نقش‌های Seed، نرمال‌ساز، ارزیاب مجوزها و `exceedsActorPermissions` (مشترک سرور و کلاینت) |
| [`lib/cms/db.ts`](../lib/cms/db.ts) | اسکیمای ۱۰ جدولی SQLite، `KPRC_DATA_DIR`، `withTransaction`، `PRIVATE_UPLOADS_DIR` و Seed خودکار با `0o600` |
| [`lib/cms/rate-limit.ts`](../lib/cms/rate-limit.ts) | محدودیت نرخ پایدار روی جدول `rate_limits` و استخراج `getClientIp` |
| [`lib/cms/validation.ts`](../lib/cms/validation.ts) | اعتبارسنجی سرورساید آیتم‌های ۲۳ کلکسیون و ۹ بخش تنظیمات (URL، تاریخ، نوع داده، سقف حجم) |
| [`lib/cms/auth.ts`](../lib/cms/auth.ts) | CRUD نقش‌ها و کاربران، `verifySameOrigin`، سیاست رمز عبور، `scrypt` و ابطال نشست‌ها |
| [`lib/cms/repo.ts`](../lib/cms/repo.ts) | صفحه‌بندی SQL، فیلتر وضعیت/نوع، قفل خوش‌بینانه (`409`)، `submission_attachments` و `audit_logs` |
| [`lib/cms/uploads.ts`](../lib/cms/uploads.ts) | اعتبارسنجی Magic Bytes، ذخیره عمومی/خصوصی و صفحه‌بندی کتابخانه رسانه |
| [`app/api/health/route.ts`](../app/api/health/route.ts) | بررسی سلامت سرویس و اتصال SQLite (`GET /api/health`) |
| [`components/admin/PaginationBar.tsx`](../components/admin/PaginationBar.tsx) | کامپوننت مشترک صفحه‌بندی در پنل مدیریت |
| [`components/admin/RolesPanel.tsx`](../components/admin/RolesPanel.tsx) | رابط گرافیکی ماتریس سطوح دسترسی، الگوهای آماده، جستجو و عملیات گروهی |
| [`components/admin/AdminDashboard.tsx`](../components/admin/AdminDashboard.tsx) | پوسته داشبورد با فیلتر پویا، صفحه‌بندی سمت سرور، جلوگیری از ذخیره تنظیمات کهنه و قفل خوش‌بینانه |
| [`components/admin/EnterprisePanels.tsx`](../components/admin/EnterprisePanels.tsx) | پنل‌های `UsersPanel` (با بازنشانی رمز و فیلتر نقش‌های مجاز)، `TrashPanel` و `AuditPanel` |
| [`tests/cms-security-e2e.test.mjs`](../tests/cms-security-e2e.test.mjs) | مجموعه تست‌های دائمی E2E امنیت، RBAC، اعتبارسنجی، قفل همزمانی، صفحه‌بندی و نشست‌ها (`npm test`) |
