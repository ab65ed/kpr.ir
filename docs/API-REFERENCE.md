# مرجع کامل APIها (`app/api/`)

تمام **۲۶ مسیر API** پروژه با `runtime = "nodejs"` و `dynamic = "force-dynamic"` اجرا می‌شوند. مسیرهای مدیریتی از طریق کوکی نشست `HttpOnly` (`kprc_admin_session`)، بررسی `Origin` / `Sec-Fetch-Site` (`CSRF`)، هدر `Cache-Control: private, no-store` و کنترل دسترسی پویا (`Enterprise RBAC`) محافظت می‌شوند.

---

## ۰. پایش سلامت سرویس (`/api/health`)

| متد | مسیر | دسترسی | شرح |
|---|---|---|---|
| `GET` | `/api/health` | عمومی | اجرای `SELECT 1` روی SQLite و بازگرداندن `{ ok: true, status: "healthy", timestamp }` (`200`) یا `503` با `Cache-Control: no-store` |

---

## ۱. احراز هویت و نشست (`/api/auth/*`)

| متد | مسیر | دسترسی | شرح و پارامترها |
|---|---|---|---|
| `POST` | `/api/auth/login` | عمومی (محدودیت نرخ پایدار SQLite) | ورود با `{ username, password }` (حساس‌نبودن نام کاربری به حروف بزرگ/کوچک)؛ محدودیت ۳ سطل (**۵/۱۵ دقیقه برای `IP:username`**، **۱۵/۱۵ دقیقه برای `username`** و **۲۰/۱۵ دقیقه برای `IP`** ← `429` با `Retry-After`)؛ ثبت `AUTH_LOGIN_SUCCESS`/`AUTH_LOGIN_FAILED` + IP |
| `POST` | `/api/auth/logout` | نشست فعال | حذف نشست از `admin_sessions`، پاک کردن کوکی و ثبت `AUTH_LOGOUT` + IP |
| `GET` | `/api/auth/me` | نشست فعال | بازگرداندن `{ user: { id, username, displayName, role, roleName, permissions } }` (یا `401`) |
| `POST` | `/api/auth/password` | هر کاربر واردشده | محدودیت **۵ درخواست در ۱۵ دقیقه به ازای هر کاربر**؛ تغییر رمز عبور (`8..128` کاراکتر)، ابطال سایر نشست‌های فعال کاربر، حذف خودکار `.admin-bootstrap.txt` و ثبت `AUTH_PASSWORD_CHANGE` + IP |

---

## ۲. خواندن عمومی محتوای CMS و رسانه (`/api/cms/*` و `/api/uploads/*`)

| متد | مسیر | شرح و پارامترها |
|---|---|---|
| `GET` | `/api/cms/[collection]` | دریافت لیست آیتم‌های فعال کلکسیون (`?id=` فقط با وضعیت عمومی، `?q=` جستجو، `?type=` فیلتر SQL برای `auctions`، `?limit=` و `?offset=` ← پاسخ شامل `{ data, count, total, limit, offset, hasMore }`) |
| `GET` | `/api/cms/settings` | دریافت تنظیمات عمومی سایت فیلترشده روی Allowlist کلیدهای `SETTING_LABELS` (همراه با merge پیش‌فرض‌های `page_headers`) |
| `GET` | `/api/cms/settings/[key]` | دریافت مقدار یک کلید تنظیم مجاز (`Object.hasOwn(SETTING_LABELS, key)`؛ کلید نامعتبر ← `404`) |
| `GET` | `/api/uploads/[name]` | سرو فایل‌های عمومی آپلودشده از `data/uploads/` با محافظت در برابر Path Traversal، هدر `nosniff`، کش ۱ ساله و `CSP sandbox` برای `SVG` |

---

## ۳. ثبت فرم‌های عمومی مخاطبان (`/api/submissions`)

| متد | مسیر | محدودیت نرخ | فرمت ورودی |
|---|---|---|---|
| `POST` | `/api/submissions` | **۲۰ درخواست در ۱۰ دقیقه** به ازای هر IP (SQLite) | `application/json` (سقف `128 KB`) یا `multipart/form-data` (سقف `22 MB`، حداکثر ۳ فایل و `20 MB` تجمیعی) |

- **انواع مجاز (`formType`):** `contact`، `survey`، `resume`، `invite_company`، `auction_bid`.
- **Allowlist و اعتبارسنجی یکپارچه:** فیلدهای اضافی (از جمله `attachments` جعلی) حذف می‌شوند، ارسال فایل روی `contact` و `survey` مسدود است (`400`)، طول فیلدها محدود است (`4000` کاراکتر)، و `jobId`/`auctionId` در صورت ارسال با آیتم فعال در دیتابیس تطبیق داده می‌شوند.
- **ذخیره‌سازی امن پیوست‌ها:** امضای باینری (Magic Bytes) و پسوند مجاز (بدون `SVG`) پیش از نوشتن روی دیسک بررسی شده، فایل در `data/private-uploads/` و متادیتا در `submission_attachments` به‌صورت تراکنشی ثبت می‌شود.
- **پاسخ موفق (`201 Created`):** `{ "ok": true, "id": "...", "trackingCode": "RES-...-XXXXXXXX" }` (پسوند تصادفی ۴ بایتی / ۸ هگز همراه با retry در برخورد یکتا).

---

## ۴. مسیرهای مدیریتی پنل (`/api/admin/*`)

> تمام مسیرهای زیر در صورت نداشتن نشست معتبر پاسخ `401`، در درخواست‌های تغییردهنده بین‌دامنه‌ای `403` و در صورت کافی نبودن مجوز در ماتریس `RolePermissions` (ببینید: [`docs/RBAC-AND-CMS-GOVERNANCE.md`](./RBAC-AND-CMS-GOVERNANCE.md)) پاسخ `403` برمی‌گردانند.

### الف) داشبورد و گزارش‌ها

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/overview` | هر نشست فعال | آمار کلکسیون‌ها، آپلودها، سطل زباله، ممیزی، کاربران، نقش‌ها و آخرین فرم‌ها فیلترشده مطابق ماتریس RBAC |
| `GET` | `/api/admin/audit` | `audit: true` | لیست گزارش ممیزی ۲۱گانه همراه با `ip` و صفحه‌بندی (`?action=`, `?limit=`, `?offset=` ← `{ data, total, limit, offset, hasMore }`) |

### ب) مدیریت ۲۳ کلکسیون محتوایی

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/items/[collection]` | `view` یا `manage` | لیست صفحه‌بندی‌شده (`?q=`, `?status=`, `?limit=`, `?offset=` ← `{ data, total, limit, offset, hasMore }`) |
| `POST` | `/api/admin/items/[collection]` | `manage` | اعتبارسنجی سرورساید (`validateItemPayload`) + ایجاد آیتم + ثبت `ITEM_CREATE` |
| `GET` | `/api/admin/items/[collection]/[id]` | `view` یا `manage` | دریافت جزئیات به‌روز یک رکورد (پیش از باز کردن مودال ویرایش فراخوانی می‌شود) |
| `PATCH` | `/api/admin/items/[collection]/[id]` | `manage` | اعتبارسنجی سرورساید + قفل خوش‌بینانه (`expectedUpdatedAt` ← **`409 Conflict`** در تعارض) + ثبت `ITEM_UPDATE` |
| `DELETE` | `/api/admin/items/[collection]/[id]` | `manage` | انتقال به سطل زباله (Soft Delete) + ثبت `ITEM_TRASH` |

### پ) تنظیمات سراسری سایت

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/settings/[key]` | `view` یا `manage` | دریافت `{ key, label, value, updatedAt }` |
| `PUT` | `/api/admin/settings/[key]` | `manage` | اعتبارسنجی سرورساید (`validateSettingPayload`) + قفل خوش‌بینانه (`expectedUpdatedAt` ← **`409 Conflict`**) + ثبت `SETTING_UPDATE` |

### ت) مدیریت فرم‌های دریافتی (CRM Inbox) و پیوست‌های محرمانه

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/submissions` | حداقل یک نوع فرم مجاز | لیست صفحه‌بندی‌شده (`?formType=`, `?status=`, `?limit=`, `?offset=`) فیلترشده مطابق RBAC |
| `PATCH` | `/api/admin/submissions/[id]` | `manage` روی نوع فرم | تغییر وضعیت بین `NEW` / `REVIEWED` / `ARCHIVED` + ثبت `SUBMISSION_STATUS` |
| `DELETE` | `/api/admin/submissions/[id]` | `manage` روی نوع فرم | حذف فرم و پاک‌سازی **صرفاً فایل‌های ثبت‌شده در `submission_attachments`** (یا `attachment_path` قدیمی) + ثبت `SUBMISSION_DELETE` |
| `GET` | `/api/admin/submissions/file/[name]` | `view` یا `manage` روی نوع فرم | دانلود امن از `data/private-uploads/` با `private, no-store`، `nosniff`، `CSP sandbox` و ثبت `SUBMISSION_FILE_DOWNLOAD` + IP |

### ث) کتابخانه رسانه عمومی (Uploads)

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/uploads` | `view` / `upload` / `manage` | لیست صفحه‌بندی‌شده (`?limit=`, `?offset=`) |
| `POST` | `/api/admin/uploads` | `upload` یا `manage` | آپلود فایل (`multipart/form-data`، حداکثر `10 MB` + Magic Bytes) |
| `DELETE` | `/api/admin/uploads/[id]` | `manage` | حذف فایل از دیسک و جدول `uploads` + ثبت `UPLOAD_DELETE` |

### ج) سطل زباله و بازیابی (Trash)

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/trash` | `view` / `restore` / `purge` | لیست صفحه‌بندی‌شده (`?limit=`, `?offset=`) محدود به کلکسیون‌های مجاز |
| `POST` | `/api/admin/trash/[collection]/[id]` | `restore`/`purge` + `collections[c] = manage` | بازیابی آیتم از سطل زباله + ثبت `ITEM_RESTORE` |
| `DELETE` | `/api/admin/trash/[collection]/[id]` | `purge` + `collections[c] = manage` | حذف دائم **فقط از سطل زباله (`deleted_at IS NOT NULL`)** + ثبت `ITEM_PURGE` |

### چ) مدیریت کاربران سامانه

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/users` | `manageUsers` | فهرست کاربران پنل همراه با نام نقش |
| `POST` | `/api/admin/users` | `manageUsers` | ایجاد کاربر جدید (پیش‌فرض نقش `viewer`؛ مسدودیت ارتقای دسترسی بالاتر از عامل) |
| `PATCH` | `/api/admin/users/[id]` | `manageUsers` | تغییر نقش، نام نمایشی، فعال/غیرفعال‌سازی یا بازنشانی رمز (با ابطال تمام نشست‌های کاربر و بررسی `exceedsActorPermissions`) |
| `DELETE` | `/api/admin/users/[id]` | `manageUsers` | حذف کاربر (با محافظت از خود کاربر، نقش‌های بالاتر و آخرین مدیر کل فعال) |

### ح) مدیریت نقش‌ها و ماتریس سطوح دسترسی (`/api/admin/roles`)

| متد | مسیر | مجوز لازم | توضیح |
|---|---|---|---|
| `GET` | `/api/admin/roles` | `manageRoles` یا `manageUsers` | لیست تمام نقش‌ها همراه با `userCount`، ماتریس `permissions` و فلگ `assignable` |
| `POST` | `/api/admin/roles` | `manageRoles` | تعریف نقش سفارشی جدید در سقف دسترسی‌های عامل + ثبت `ROLE_CREATE` |
| `GET` | `/api/admin/roles/[slug]` | `manageRoles` | دریافت جزئیات و ماتریس دسترسی یک نقش |
| `PATCH` | `/api/admin/roles/[slug]` | `manageRoles` | ویرایش نقش (نقش‌های سیستمی، نقش خود عامل و `isSuperAdmin` برای غیر مدیرکل مسدود؛ محافظت از آخرین مدیرکل) + ثبت `ROLE_UPDATE` با `diffSummary` |
| `DELETE` | `/api/admin/roles/[slug]` | `manageRoles` | حذف نقش سفارشی بلااستفاده در سقف دسترسی‌های عامل + ثبت `ROLE_DELETE` |
