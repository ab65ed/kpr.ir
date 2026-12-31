# راهنمای استقرار، نگهداری، بکاپ و امنیت (Deployment & Security)

این سند مراحل استقرار تولید، مدیریت فایل دیتابیس SQLite، بکاپ‌گیری و معماری امنیتی پورتال **پتروپالایش کنگان (KPRC)** را شرح می‌دهد.

---

## ۱. پیش‌نیازهای سرور تولید

- **Node.js:** نسخه **22.x** یا بالاتر (الزامی برای ماژول بومی `node:sqlite`)
- **فضای دیسک پایدار:** برای پوشه `data/` شامل دیتابیس `kprc-cms.sqlite` و فایل‌های آپلودشده `data/uploads/`
- **Reverse Proxy (پیشنهادی):** Nginx یا Caddy با گواهی TLS/HTTPS برای ارسال ترافیک به پورت داخلی Next.js (مثلاً `3002`)

---

## ۲. مراحل بیلد و اجرای تولید

```bash
# ۱. دریافت آخرین نسخه کد
git pull origin main

# ۲. نصب دقیق وابستگی‌ها از lockfile
npm ci

# ۳. بررسی تایپ‌های TypeScript
npx tsc --noEmit

# ۴. ساخت بیلد تولید
npm run build

# ۵. اجرای سرور تولید
NODE_ENV=production \
NEXT_PUBLIC_SITE_URL=https://kpr-co.com \
KPRC_SECURE_COOKIE=1 \
npx next start -p 3002 -H 127.0.0.1
```

> **نکته:** در صورت اجرا با `systemd` یا `pm2`، حتماً دایرکتوری کاری (`WorkingDirectory`) را ریشه پروژه قرار دهید تا مسیر نسبی `data/kprc-cms.sqlite` و `data/uploads/` ثابت بماند. همچنین از اجرای چند نمونه همزمان (Cluster Mode) روی یک فایل SQLite خودداری کنید و اپلیکیشن را به‌صورت تک‌پردازش (`single instance`) اجرا نمایید.

---

## ۳. راه‌اندازی امن حساب مدیر اولیه (Bootstrap)

هنگامی که دیتابیس `data/kprc-cms.sqlite` هنوز کاربری ندارد (`lib/cms/db.ts`):
1. اگر متغیرهای `KPRC_ADMIN_USER` و `KPRC_ADMIN_PASSWORD` تنظیم شده باشند، کاربر اولیه با همان مشخصات ساخته می‌شود و هیچ فایلی روی دیسک نوشته نمی‌شود.
2. اگر `KPRC_ADMIN_PASSWORD` تنظیم نشده باشد، یک رمز عبور تصادفی تولید و در `data/.admin-bootstrap.txt` ذخیره می‌شود.
3. **چک‌لیست پس از اولین ورود:**
   - ورود به `/admin` و تغییر رمز عبور از بخش «امنیت»
   - حذف فایل `data/.admin-bootstrap.txt` از سرور
   - ساخت حساب‌های مجزا برای هر واحد (`editor`، `hr`، `procurement`، `viewer`) به‌جای اشتراک‌گذاری حساب `admin`

---

## ۴. بکاپ‌گیری و بازیابی دیتابیس و آپلودها

چون دیتابیس در حالت **WAL** (`kprc-cms.sqlite` + `-wal` + `-shm`) کار می‌کند، برای بکاپ سالم بدون نیاز به خاموش کردن سرور، از دستور آنلاین SQLite یا `checkpoint` استفاده کنید:

```bash
# بکاپ آنلاین و امن از دیتابیس SQLite
mkdir -p /backups/kprc
sqlite3 data/kprc-cms.sqlite ".backup '/backups/kprc/kprc-cms-$(date +%F).sqlite'"

# بکاپ از فایل‌های آپلودشده و پیوست فرم‌ها
tar -czf "/backups/kprc/uploads-$(date +%F).tar.gz" data/uploads
```

### بازیابی (Restore)
1. سرویس Next.js را متوقف کنید.
2. فایل‌های قدیمی `data/kprc-cms.sqlite`، `data/kprc-cms.sqlite-wal` و `data/kprc-cms.sqlite-shm` را حذف یا جابه‌جا کنید.
3. فایل بکاپ را در `data/kprc-cms.sqlite` قرار داده و آرشیو `data/uploads/` را استخراج کنید.
4. سرویس Next.js را مجدداً اجرا کنید.

> پوشه `data/` به‌طور کامل در `.gitignore` قرار دارد تا هیچ‌گاه دیتابیس، فایل‌های آپلودشده یا اطلاعات ورود به مخزن گیت وارد نشوند.

---

## ۵. معماری امنیتی پیاده‌سازی‌شده

### الف) احراز هویت و کنترل دسترسی (`lib/cms/auth.ts`)
- **هش رمز عبور:** استفاده از `crypto.scryptSync` با Salt تصادفی ۱۶ بایتی و مقایسه مقاوم در برابر Timing Attack (`crypto.timingSafeEqual`).
- **مدیریت نشست:** تولید توکن تصادفی ۳۲ بایتی، ذخیره هش `SHA-256` توکن در دیتابیس، اعتبار ۱۲ ساعته، کوکی `HttpOnly` و `SameSite=Lax` (و `Secure` هنگام `KPRC_SECURE_COOKIE=1`).
- **محدودیت نرخ (Rate Limiting):**
  - ورود (`/api/auth/login`): حداکثر **۵ تلاش ناموفق در ۱۵ دقیقه** به ازای هر `IP:username` (`429 Too Many Requests`).
  - ثبت فرم‌های عمومی (`/api/submissions`): حداکثر **۲۰ درخواست در ۱۰ دقیقه** به ازای هر IP.

### ب) هدرهای امنیتی و CSP (`next.config.ts`)
روی تمام مسیرهای سایت (`/:path*`) هدرهای زیر به‌صورت اجباری اعمال می‌شوند:
- **`Content-Security-Policy`:**
  - `default-src 'self'`
  - `script-src 'self' 'unsafe-inline'` *(مقدار `'unsafe-eval'` صرفاً در محیط توسعه برای HMR فعال است و در تولید حذف می‌شود)*
  - `img-src 'self' data: blob: https://s3-new.kpr-co.com https://static.neshan.org`
  - `frame-src https://www.openstreetmap.org`
  - `object-src 'none'`، `base-uri 'self'`، `form-action 'self'`، `frame-ancestors 'self'`
- **`X-Content-Type-Options: nosniff`**
- **`X-Frame-Options: SAMEORIGIN`**
- **`Referrer-Policy: strict-origin-when-cross-origin`**
- **`Permissions-Policy: camera=(), microphone=(), geolocation=()`**

### پ) امنیت آپلود و سرو فایل (`lib/cms/uploads.ts` و `app/api/uploads/[name]/route.ts`)
- محدودیت حجم فایل: **`10 MB`**
- لیست سفید پسوندها: `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.svg`, `.pdf`, `.doc`, `.docx`
- جلوگیری از Path Traversal با `path.basename()` و رد کردن مسیرهای شامل `..`
- ایزوله‌سازی فایل‌های `SVG` با هدر `Content-Security-Policy: default-src 'none'; sandbox` هنگام سرو
