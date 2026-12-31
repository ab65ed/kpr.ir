# مرجع کامل APIها (`app/api/`)

تمام ۲۵ مسیر API پروژه با `runtime = "nodejs"` و `dynamic = "force-dynamic"` اجرا می‌شوند. مسیرهای مدیریتی از طریق کوکی نشست `HttpOnly` (`kprc_admin_session`) و کنترل دسترسی پویا (`Enterprise RBAC`) محافظت می‌شوند.

---

## ۱. احراز هویت و نشست (`/api/auth/*`)

| متد | مسیر | دسترسی | شرح و پارامترها |
|---|---|---|---|
| `POST` | `/api/auth/login` | عمومی (محدودیت نرخ) | ورود با `{ username, password }`؛ محدودیت **۵ تلاش ناموفق در ۱۵ دقیقه به ازای هر `IP:username`** و **۲۰ تلاش ناموفق در ۱۵ دقیقه به ازای هر IP** (کد `429` با `Retry-After`)؛ ست کردن کوکی نشست ۱۲ ساعته |
| `POST` | `/api/auth/logout` | نشست فعال | حذف نشست از جدول `admin_sessions` و پاک کردن کوکی |
| `GET` | `/api/auth/me` | عمومی / نشست | بازگرداندن اطلاعات کاربر واردشده (`{ user }`) یا `null` |
| `POST` | `/api/auth/password` | هر کاربر واردشده | تغییر رمز عبور کاربر جاری با `{ currentPassword, newPassword }` (حداقل ۸ کاراکتر) |

---

## ۲. خواندن عمومی محتوای CMS و رسانه (`/api/cms/*` و `/api/uploads/*`)

| متد | مسیر | شرح و پارامترها |
|---|---|---|
| `GET` | `/api/cms/[collection]` | دریافت لیست آیتم‌های فعال کلکسیون (`?id=` برای یک آیتم خاص **فقط با وضعیت عمومی/فعال**، `?q=` برای جستجو) |
| `GET` | `/api/cms/settings` | دریافت کلیه تنظیمات عمومی سایت |
| `GET` | `/api/cms/settings/[key]` | دریافت مقدار یک کلید تنظیم مشخص (`nav`، `footer`، `contact`، `page_headers` و …) |
| `GET` | `/api/uploads/[name]` | سرو فایل‌های عمومی آپلودشده از `data/uploads/` با محافظت در برابر Path Traversal، هدر `nosniff`، کش ۱ ساله و `CSP sandbox` برای فایل‌های `SVG` |

---

## ۳. ثبت فرم‌های عمومی مخاطبان (`/api/submissions`)

| متد | مسیر | محدودیت نرخ | فرمت ورودی |
|---|---|---|---|
| `POST` | `/api/submissions` | **۲۰ درخواست در ۱۰ دقیقه** به ازای هر IP | `application/json` (برای `contact`، `survey`) یا `multipart/form-data` (برای `resume`، `invite_company`، `auction_bid` همراه با فایل) |

- **انواع مجاز (`formType`):** `contact`، `survey`، `resume`، `invite_company`، `auction_bid`.
- **ذخیره‌سازی امن پیوست‌ها:** اعتبارسنجی تمام فیلدها، پسوند مجاز (بدون `SVG`) و امضای باینری فایل (Magic Bytes) **پیش از نوشتن روی دیسک** انجام می‌شود و فایل‌ها در پوشه خصوصی `data/private-uploads/` ذخیره می‌شوند (بدون انتشار عمومی و با rollback خودکار در صورت خطا).
- **پاسخ موفق (`201 Created`):**
  ```json
  { "ok": true, "id": "...", "trackingCode": "KPRC-..." }
  ```
- **اعتبارسنجی‌های اجباری:**
  - فرمت ایمیل معتبر (در صورت ارسال)
  - `resume`: `fullName`، `phoneNumber`، `email` و فایل رزومه
  - `invite_company`: `nationalId`، `economicCode`، `email` و فایل روزنامه رسمی (`newspaper`)
  - `auction_bid`: `fullName`، `companyName`، `nationalID`، `email` و فیش واریزی (`file`) — همراه با `auctionId`، `auctionNumber` و `auctionSubject`
  - `contact`: `firstName`، `lastName`، `phoneNumber`، `description`
  - `survey`: `companyName`

---

## ۴. مسیرهای مدیریتی پنل (`/api/admin/*`)

> تمام مسیرهای زیر در صورت نداشتن نشست معتبر پاسخ `401` و در صورت کافی نبودن نقش، پاسخ `403` برمی‌گردانند.

### الف) داشبورد و گزارش‌ها

| متد | مسیر | نقش مجاز | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/overview` | همه نقش‌ها | آمار کلکسیون‌ها، آپلودها، سطل زباله، ممیزی، کاربران و آمار/لیست فرم‌های ارسالی **متناسب با محدوده RBAC نقش** |
| `GET` | `/api/admin/audit` | همه نقش‌ها | لیست گزارش ممیزی (پشتیبانی از `?action=` برای فیلتر نوع عملیات) |

### ب) مدیریت ۲۳ کلکسیون محتوایی

| متد | مسیر | نقش مجاز | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/items/[collection]` | همه نقش‌ها | لیست رکوردهای کلکسیون (پشتیبانی از `?q=` برای جستجو و `?status=`) |
| `POST` | `/api/admin/items/[collection]` | `admin`، `editor` (و `hr`/`procurement` در کلکسیون‌های مجاز خود) | ایجاد آیتم جدید + ثبت خودکار در `audit_logs` |
| `GET` | `/api/admin/items/[collection]/[id]` | همه نقش‌ها | دریافت جزئیات یک رکورد |
| `PATCH` | `/api/admin/items/[collection]/[id]` | مطابق مجوز کلکسیون | ویرایش رکورد + ثبت در `audit_logs` |
| `DELETE` | `/api/admin/items/[collection]/[id]` | مطابق مجوز کلکسیون | انتقال به سطل زباله (Soft Delete) + ثبت در `audit_logs` |

### پ) تنظیمات سایت

| متد | مسیر | نقش مجاز | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/settings/[key]` | همه نقش‌ها | دریافت مقدار JSON کلید تنظیم |
| `PUT` | `/api/admin/settings/[key]` | فقط `admin` و `editor` | ذخیره تنظیمات (اعمال آنی روی سایت) + ثبت در `audit_logs` |

### ت) مدیریت فرم‌های دریافتی (CRM Inbox) و پیوست‌های محرمانه

| متد | مسیر | نقش مجاز | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/submissions` | همه نقش‌ها (فیلترشده بر اساس RBAC) | لیست فرم‌ها (`hr` فقط `resume`؛ `procurement` فقط `auction_bid` و `invite_company`؛ سایر نقش‌ها همه فرم‌ها) |
| `PATCH` | `/api/admin/submissions/[id]` | غیر از `viewer` و در محدوده نوع فرم نقش | تغییر وضعیت بین `NEW` / `REVIEWED` / `ARCHIVED` |
| `DELETE` | `/api/admin/submissions/[id]` | غیر از `viewer` و در محدوده نوع فرم نقش | حذف رکورد فرم دریافتی و پاک‌سازی فایل‌های پیوست خصوصی مرتبط از دیسک |
| `GET` | `/api/admin/submissions/file/[name]` | نشست معتبر + مجوز RBAC نوع فرم مرتبط | دانلود امن پیوست خصوصی از `data/private-uploads/` با هدرهای `Cache-Control: private, no-store`، `nosniff` و `CSP sandbox` |

### ث) کتابخانه رسانه عمومی (Uploads)

| متد | مسیر | نقش مجاز | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/uploads` | همه نقش‌ها | لیست تا ۳۰۰ فایل اخیر آپلودشده در کتابخانه رسانه عمومی |
| `POST` | `/api/admin/uploads` | غیر از `viewer` | آپلود فایل (`multipart/form-data`، حداکثر `10 MB` + اعتبارسنجی Magic Bytes) و بازگرداندن لینک `/api/uploads/...` |
| `DELETE` | `/api/admin/uploads/[id]` | غیر از `viewer` | حذف فایل از دیسک و جدول `uploads` |

### ج) سطل زباله و بازیابی (Trash)

| متد | مسیر | نقش مجاز | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/trash` | همه نقش‌ها | لیست همه آیتم‌های حذف نرم‌شده (`deleted_at IS NOT NULL`) |
| `POST` | `/api/admin/trash/[collection]/[id]` | غیر از `viewer` | بازیابی آیتم از سطل زباله |
| `DELETE` | `/api/admin/trash/[collection]/[id]` | **فقط `admin`** | حذف دائم و غیرقابل بازگشت (`Purge`) |

### چ) مدیریت کاربران سامانه

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/users` | `manageUsers` | فهرست تمام کاربران پنل همراه با نام نقش |
| `POST` | `/api/admin/users` | `manageUsers` | ایجاد کاربر جدید با هر یک از نقش‌های سیستمی یا سفارشی |
| `PATCH` | `/api/admin/users/[id]` | `manageUsers` | تغییر نقش، نام نمایشی، رمز یا فعال/غیرفعال‌سازی (`isActive`) |
| `DELETE` | `/api/admin/users/[id]` | `manageUsers` | حذف کاربر (با محافظت از خود کاربر و آخرین مدیر کل فعال) |

### ح) مدیریت نقش‌ها و ماتریس سطوح دسترسی (`/api/admin/roles`)

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/roles` | `manageRoles` یا `manageUsers` | لیست تمام نقش‌های سیستمی و سفارشی همراه با تعداد کاربران و ماتریس `permissions` |
| `POST` | `/api/admin/roles` | `manageRoles` | تعریف نقش سفارشی جدید (`slug`، `name`، `description`، `permissions`) + ثبت `ROLE_CREATE` |
| `GET` | `/api/admin/roles/[slug]` | `manageRoles` | دریافت جزئیات و ماتریس دسترسی یک نقش |
| `PATCH` | `/api/admin/roles/[slug]` | `manageRoles` | ویرایش نام/توضیحات/ماتریس دسترسی نقش یا بازنشانی پیش‌فرض (`resetToDefault: true`) + ثبت `ROLE_UPDATE` |
| `DELETE` | `/api/admin/roles/[slug]` | `manageRoles` | حذف نقش سفارشی (نقش‌های سیستمی و نقش‌های دارای کاربر مسدودند) + ثبت `ROLE_DELETE` |
