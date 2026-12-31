# مرجع کامل APIها (`app/api/`)

تمام ۲۵ مسیر API پروژه با `runtime = "nodejs"` و `dynamic = "force-dynamic"` اجرا می‌شوند. مسیرهای مدیریتی از طریق کوکی نشست `HttpOnly` (`kprc_admin_session`) و کنترل دسترسی پویا (`Enterprise RBAC`) محافظت می‌شوند.

---

## ۱. احراز هویت و نشست (`/api/auth/*`)

| متد | مسیر | دسترسی | شرح و پارامترها |
|---|---|---|---|
| `POST` | `/api/auth/login` | عمومی (محدودیت نرخ) | ورود با `{ username, password }`؛ محدودیت **۵ تلاش ناموفق در ۱۵ دقیقه به ازای هر `IP:username`** و **۲۰ تلاش ناموفق در ۱۵ دقیقه به ازای هر IP** (کد `429` با `Retry-After`)؛ ست کردن کوکی نشست ۱۲ ساعته |
| `POST` | `/api/auth/logout` | نشست فعال | حذف نشست از جدول `admin_sessions` و پاک کردن کوکی |
| `GET` | `/api/auth/me` | نشست فعال | بازگرداندن `{ user: { id, username, displayName, role, roleName, permissions } }` (یا `401` در صورت عدم ورود) |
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

> تمام مسیرهای زیر در صورت نداشتن نشست معتبر پاسخ `401` و در صورت کافی نبودن مجوز در ماتریس `RolePermissions` (برای جزئیات ببینید: [`docs/RBAC-AND-CMS-GOVERNANCE.md`](./RBAC-AND-CMS-GOVERNANCE.md)) پاسخ `403` برمی‌گردانند.

### الف) داشبورد و گزارش‌ها

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/overview` | هر نشست فعال | آمار کلکسیون‌ها، آپلودها، سطل زباله، ممیزی، کاربران، نقش‌ها و آخرین فرم‌ها **دقیقاً فیلترشده مطابق ماتریس RBAC کاربر** |
| `GET` | `/api/admin/audit` | `audit: true` | لیست گزارش ممیزی ۱۶گانه (پشتیبانی از `?action=` و `?limit=`) |

### ب) مدیریت ۲۳ کلکسیون محتوایی

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/items/[collection]` | `collections[c]` برابر `view` یا `manage` | لیست رکوردهای کلکسیون (پشتیبانی از `?q=` برای جستجو) |
| `POST` | `/api/admin/items/[collection]` | `collections[c]` برابر `manage` | ایجاد آیتم جدید + ثبت `ITEM_CREATE` در `audit_logs` |
| `GET` | `/api/admin/items/[collection]/[id]` | `collections[c]` برابر `view` یا `manage` | دریافت جزئیات یک رکورد |
| `PATCH` | `/api/admin/items/[collection]/[id]` | `collections[c]` برابر `manage` | ویرایش رکورد + ثبت `ITEM_UPDATE` در `audit_logs` |
| `DELETE` | `/api/admin/items/[collection]/[id]` | `collections[c]` برابر `manage` | انتقال به سطل زباله (Soft Delete) + ثبت `ITEM_TRASH` در `audit_logs` |

### پ) تنظیمات سراسری سایت

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/settings/[key]` | `settings[key]` برابر `view` یا `manage` | دریافت مقدار JSON کلید تنظیم |
| `PUT` | `/api/admin/settings/[key]` | `settings[key]` برابر `manage` | ذخیره تنظیمات (اعمال آنی روی سایت) + ثبت `SETTING_UPDATE` |

### ت) مدیریت فرم‌های دریافتی (CRM Inbox) و پیوست‌های محرمانه

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/submissions` | حداقل یک `submissions[t]` در سطح `view`/`manage` | لیست فرم‌ها فیلترشده بر اساس انواع مجاز نقش (درخواست `?formType=` غیرمجاز ← `403`) |
| `PATCH` | `/api/admin/submissions/[id]` | `submissions[formType]` برابر `manage` | تغییر وضعیت بین `NEW` / `REVIEWED` / `ARCHIVED` + ثبت `SUBMISSION_STATUS` |
| `DELETE` | `/api/admin/submissions/[id]` | `submissions[formType]` برابر `manage` | حذف رکورد فرم دریافتی و پاک‌سازی فایل‌های پیوست خصوصی مرتبط از دیسک + ثبت `SUBMISSION_DELETE` |
| `GET` | `/api/admin/submissions/file/[name]` | `submissions[formType]` برابر `view` یا `manage` | دانلود امن پیوست خصوصی از `data/private-uploads/` با هدرهای `Cache-Control: private, no-store`، `nosniff` و `CSP sandbox` |

### ث) کتابخانه رسانه عمومی (Uploads)

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/uploads` | `media` برابر `view` / `upload` / `manage` | لیست تا ۱۵۰ فایل اخیر آپلودشده در کتابخانه رسانه عمومی |
| `POST` | `/api/admin/uploads` | `media` برابر `upload` یا `manage` | آپلود فایل (`multipart/form-data`، حداکثر `10 MB` + اعتبارسنجی Magic Bytes) و بازگرداندن `/api/uploads/...` |
| `DELETE` | `/api/admin/uploads/[id]` | `media` برابر `manage` | حذف فایل از دیسک و جدول `uploads` + ثبت `UPLOAD_DELETE` |

### ج) سطل زباله و بازیابی (Trash)

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/trash` | `trash` برابر `view` / `restore` / `purge` | لیست آیتم‌های حذف نرم‌شده **محدود به کلکسیون‌های قابل مشاهده نقش** |
| `POST` | `/api/admin/trash/[collection]/[id]` | `trash` برابر `restore`/`purge` + `collections[c] = manage` | بازیابی آیتم از سطل زباله + ثبت `ITEM_RESTORE` |
| `DELETE` | `/api/admin/trash/[collection]/[id]` | `trash` برابر `purge` + `collections[c] = manage` | حذف دائم و غیرقابل بازگشت (`Purge`) + ثبت `ITEM_PURGE` |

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
