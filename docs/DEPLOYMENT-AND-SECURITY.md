# راهنمای استقرار، نگهداری، بکاپ و امنیت (Deployment & Security)

این سند مراحل استقرار تولید، مدیریت فایل دیتابیس SQLite، بکاپ‌گیری و معماری امنیتی پورتال **پتروپالایش کنگان (KPRC)** را شرح می‌دهد.

---

## ۱. پیش‌نیازهای سرور تولید

- **Node.js:** نسخه **22.x** یا بالاتر (الزامی برای ماژول بومی `node:sqlite`)
- **فضای دیسک پایدار:** برای پوشه `data/` شامل دیتابیس `kprc-cms.sqlite`، رسانه عمومی `data/uploads/` و پیوست‌های محرمانه فرم‌ها `data/private-uploads/`
- **Reverse Proxy (پیشنهادی):** Nginx یا Caddy با گواهی TLS/HTTPS برای ارسال ترافیک به پورت داخلی Next.js (مثلاً `3002`)

---

## ۲. مراحل بیلد و اجرای تولید

```bash
# ۱. دریافت آخرین نسخه کد
git pull origin main

# ۲. نصب دقیق وابستگی‌ها از lockfile
npm ci

# ۳. بررسی تایپ‌ها و ساخت بیلد تولید
npm run typecheck
npm run build

# ۴. اجرای تست‌های E2E امنیت و CMS
npm test

# ۵. اجرای سرور تولید (کوکی Secure به‌صورت پیش‌فرض در production فعال است)
NODE_ENV=production \
NEXT_PUBLIC_SITE_URL=https://kpr-co.com \
npx next start -p 3002 -H 127.0.0.1
```

> **نکته:** در صورت اجرا با `systemd` یا `pm2`، می‌توانید مسیر داده‌ها را با `KPRC_DATA_DIR` تعیین کنید یا `WorkingDirectory` را ریشه پروژه قرار دهید. از اجرای چند نمونه همزمان (Cluster Mode) روی یک فایل SQLite خودداری کنید و اپلیکیشن را به‌صورت تک‌پردازش (`single instance`) اجرا نمایید. همچنین پایش سلامت سرویس از طریق `GET /api/health` در دسترس است.

---

## ۳. راه‌اندازی امن حساب مدیر اولیه (Bootstrap)

هنگامی که دیتابیس `data/kprc-cms.sqlite` هنوز کاربری ندارد (`lib/cms/db.ts`):
1. ۵ نقش پیش‌فرض سیستمی (`admin`، `editor`، `hr`، `procurement`، `viewer`) به‌طور خودکار در جدول `admin_roles` Seed می‌شوند.
2. اگر متغیرهای `KPRC_ADMIN_USER` و `KPRC_ADMIN_PASSWORD` (با طول معتبر `8..128` کاراکتر) تنظیم شده باشند، کاربر اولیه با همان مشخصات ساخته می‌شود و هیچ فایلی روی دیسک نوشته نمی‌شود؛ در غیر این صورت رمز تصادفی با مجوز فایل `0o600` در `data/.admin-bootstrap.txt` ذخیره می‌شود (با تغییر رمز در پنل ادمین این فایل به‌صورت خودکار پاک می‌شود).
3. **چک‌لیست پس از اولین ورود:**
   - ورود به `/admin` و تغییر رمز عبور از بخش «امنیت و رمز عبور»
   - اطمینان از حذف فایل `data/.admin-bootstrap.txt` از سرور
   - تعریف نقش‌های اختصاصی مورد نیاز هر واحد در بخش **«نقش‌ها و سطوح دسترسی»** (ببینید: [`docs/RBAC-AND-CMS-GOVERNANCE.md`](./RBAC-AND-CMS-GOVERNANCE.md)) و ساخت حساب‌های کاربری مجزا به‌جای اشتراک‌گذاری حساب `admin`

---

## ۴. بکاپ‌گیری و بازیابی دیتابیس و آپلودها

چون دیتابیس در حالت **WAL** (`kprc-cms.sqlite` + `-wal` + `-shm`) کار می‌کند، برای بکاپ سالم بدون نیاز به خاموش کردن سرور، از دستور آنلاین SQLite یا `checkpoint` استفاده کنید:

```bash
# بکاپ آنلاین و امن از دیتابیس SQLite
mkdir -p /backups/kprc
sqlite3 data/kprc-cms.sqlite ".backup '/backups/kprc/kprc-cms-$(date +%F).sqlite'"

# بکاپ از فایل‌های رسانه عمومی و پیوست‌های محرمانه فرم‌ها
tar -czf "/backups/kprc/uploads-$(date +%F).tar.gz" data/uploads data/private-uploads
```

### بازیابی (Restore)
1. سرویس Next.js را متوقف کنید.
2. فایل‌های قدیمی `data/kprc-cms.sqlite`، `data/kprc-cms.sqlite-wal` و `data/kprc-cms.sqlite-shm` را حذف یا جابه‌جا کنید.
3. فایل بکاپ را در `data/kprc-cms.sqlite` قرار داده و آرشیو `data/uploads/` و `data/private-uploads/` را استخراج کنید.
4. سرویس Next.js را مجدداً اجرا کنید.

> کل پوشه `data/` (شامل دیتابیس، `uploads/` و `private-uploads/`) به‌طور کامل در `.gitignore` قرار دارد تا هیچ‌گاه فایل‌های اجرایی یا اطلاعات محرمانه وارد مخزن گیت نشوند.

---

## ۵. تنظیم پیشنهادی Reverse Proxy (Nginx)

برای جلوگیری از جعل هدر `X-Forwarded-For` (که مبنای Rate Limiting و ثبت IP در ممیزی است) و پشتیبانی از آپلود فایل‌های فرم تا سقف تجمیعی `20 MB` (`client_max_body_size 25M`)، تنظیم زیر توصیه می‌شود:

```nginx
server {
    listen 443 ssl http2;
    server_name kpr-co.com www.kpr-co.com;
    client_max_body_size 25M;

    location / {
        proxy_pass http://127.0.0.1:3002;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## ۶. معماری امنیتی پیاده‌سازی‌شده

### الف) احراز هویت و کنترل دسترسی (`lib/cms/auth.ts` و `lib/cms/permissions.ts`)
- **هش رمز عبور و سیاست طول:** استفاده از `crypto.scryptSync` با Salt تصادفی ۱۶ بایتی و مقایسه `crypto.timingSafeEqual`؛ سیاست طول رمز `8..128` کاراکتر روی ساخت، تغییر و بازنشانی رمز و متغیر Bootstrap.
- **مدیریت نشست و ابطال خودکار:** تولید توکن تصادفی ۳۲ بایتی، ذخیره هش `SHA-256` توکن در دیتابیس، اعتبار ۱۲ ساعته، کوکی `HttpOnly` و `SameSite=Lax` (فلگ `Secure` به‌صورت پیش‌فرض در `production` فعال است). تغییر رمز عبور سایر نشست‌های کاربر را باطل می‌کند و بازنشانی رمز یا غیرفعال‌سازی توسط مدیر تمام نشست‌های آن کاربر را ابطال می‌کند.
- **کنترل دسترسی پویا (`Enterprise RBAC`):** ارزیابی زنده مجوزهای ۴۲+ قابلیت از جدول `admin_roles` روی تمام ۲۶ مسیر API، قفل تغییرناپذیر نقش `admin`، محافظت از آخرین مدیر کل فعال (حتی در تنزل نقش‌های سفارشی `isSuperAdmin`) و جلوگیری یکپارچه از ارتقای دسترسی (`exceedsActorPermissions`) روی عملیات نقش‌ها و کاربران (جزئیات کامل در [`docs/RBAC-AND-CMS-GOVERNANCE.md`](./RBAC-AND-CMS-GOVERNANCE.md)).
- **دفاع در برابر CSRF (`verifySameOrigin`):** بررسی هدرهای `Origin` و `Sec-Fetch-Site` روی تمام مسیرهای تغییردهنده `/api/admin/*` و `/api/auth/*`.
- **محدودیت نرخ پایدار روی SQLite (`lib/cms/rate-limit.ts`):**
  - ورود (`/api/auth/login`): ۳ سطل مستقل — **۵/۱۵ دقیقه برای `IP:username`**، **۱۵/۱۵ دقیقه برای `username`** و **۲۰/۱۵ دقیقه برای `IP`**.
  - ثبت فرم‌های عمومی (`/api/submissions`): **۲۰ درخواست در ۱۰ دقیقه به ازای هر IP**.
  - تغییر رمز عبور (`/api/auth/password`): **۵ درخواست در ۱۵ دقیقه به ازای هر کاربر**.

### ب) هدرهای امنیتی و CSP (`next.config.ts`)
روی تمام مسیرهای سایت (`/:path*`) هدرهای زیر به‌صورت اجباری اعمال می‌شوند:
- **`Content-Security-Policy`:** `default-src 'self'`، `script-src 'self' 'unsafe-inline'` *(مقدار `'unsafe-eval'` فقط در development)*، `img-src 'self' data: blob: https://s3-new.kpr-co.com https://static.neshan.org`، `frame-src https://www.openstreetmap.org`، `object-src 'none'`، `base-uri 'self'`، `form-action 'self'`، `frame-ancestors 'self'`.
- **`X-Content-Type-Options: nosniff`**، **`X-Frame-Options: SAMEORIGIN`**، **`Referrer-Policy: strict-origin-when-cross-origin`**، **`Permissions-Policy: camera=(), microphone=(), geolocation=()`**.
- روی `/api/admin/:path*`، `/api/auth/:path*` و `/api/health` هدر **`Cache-Control: private, no-store`** / **`no-store`** اعمال می‌شود.

### پ) امنیت آپلود و ایزوله‌سازی فایل‌های خصوصی (`lib/cms/uploads.ts`)
- محدودیت حجم تک‌فایل: **`10 MB`** (و در فرم‌های عمومی حداکثر ۳ فایل و مجموع **`20 MB`**) همراه با اعتبارسنجی دوگانه پسوند + **امضای باینری فایل (Magic Bytes)**.
- فایل‌های عمومی CMS در `data/uploads/` ذخیره و از `/api/uploads/[name]` سرو می‌شوند (فایل‌های `SVG` با `CSP: default-src 'none'; sandbox` ایزوله می‌شوند).
- پیوست‌های محرمانه فرم‌های مخاطبان (رزومه، روزنامه رسمی، فیش واریزی) بدون اجازه آپلود `SVG` در `data/private-uploads/` ذخیره شده، در جدول رابطه‌ای `submission_attachments` ثبت می‌شوند و صرفاً از مسیر `/api/admin/submissions/file/[name]` با بررسی RBAC، هدر `Cache-Control: private, no-store` و ثبت `SUBMISSION_FILE_DOWNLOAD` ارائه می‌شوند.
- جلوگیری از Path Traversal با `path.basename()` و رد مسیرهای شامل `..`.

### ت) یکپارچه‌سازی مداوم (CI) و تست‌های خودکار
- پایپ‌لاین GitHub Actions در [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) روی هر `push` و `pull_request` به شاخه `main` با Node.js 22 دستورات `npm ci`، `npm run typecheck`، `npm run build` و `npm test` را اجرا می‌کند.
