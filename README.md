# پورتال رسمی شرکت پتروپالایش کنگان (KPRC)

پورتال سازمانی و سیستم مدیریت محتوای یکپارچه (CMS + CRM Inbox) **شرکت پتروپالایش کنگان (سهامی خاص)** — ساخته‌شده با **Next.js 15 App Router**، **React 19**، **TypeScript 5.9** و دیتابیس داخلی **`node:sqlite`**.

> دامنه رسمی سایت `https://kpr-co.com` است (`kpr.ir` صرفاً نام مخزن گیت است) و معماری سایت به‌صورت **تک‌زبانه فارسی (`fa-IR` RTL خالص)** طراحی شده است.

---

## ویژگی‌های کلیدی

- **پورتال عمومی کامل (۲۱ صفحه فعال):** صفحه اصلی (اسلایدر هیرو، سخن مدیرعامل، اخبار 3D Coverflow، اطلاعیه‌ها، سامانه‌ها، روایت اعداد، کارت‌های ارزش و شمارنده‌های آماری)، معرفی جامع، پیام مدیرعامل، ارکان جهت‌ساز، گواهینامه‌ها، افتخارات، فازهای عملیاتی، مسئولیت اجتماعی، اخبار و رویدادها، گالری نمایشگاهی چندرسانه‌ای، مناقصات و مزایدات، فرصت‌های شغلی و ارسال رزومه، دعوت از شرکت‌ها، خدمات الکترونیک، نظرسنجی و تماس با ما.
- **پنل مدیریت یکپارچه (`/admin`):** مدیریت **۲۳ کلکسیون محتوایی**، **۹ بخش تنظیمات فرم‌محور (+ JSON پیشرفته)**، **۵ نوع فرم دریافتی مخاطبان با کد رهگیری**، کتابخانه رسانه، سطل زباله (Soft Delete / Restore / Purge)، گزارش ممیزی (Audit Log) و **سیستم RBAC پویا (۵ نقش پیش‌فرض + تعریف نقش‌های سفارشی نامحدود با ماتریس دسترسی بخش‌به‌بخش)**.
- **بدون وابستگی به دیتابیس خارجی:** استفاده مستقیم از `node:sqlite` در Node.js 22+ با حالت `WAL`، اعمال آنی تغییرات بدون نیاز به بیلد مجدد.
- **هویت بصری اختصاصی و امنیت تولید:** فونت داخلی `IRANSansX`، بافت گرانج رویه‌ای (`GrungeTexture`)، هدرهای امنیتی کامل (`CSP`، `X-Frame-Options`، `Permissions-Policy`) و احراز هویت `scrypt` + کوکی نشست سرورساید.

---

## نقشه مستندات پروژه

| سند | موضوع و پوشش |
|---|---|
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | معماری فنی، نقشه کامل صفحات، جریان داده، فهرست تمام کامپوننت‌ها و ماژول‌های `lib/` |
| [`docs/CMS-AND-ADMIN.md`](./docs/CMS-AND-ADMIN.md) | راهنمای عملیاتی پنل `/admin`، ساختار دیتابیس ۱۰ جدولی SQLite، هر ۲۳ کلکسیون، ۹ تنظیم و فرم‌های CRM |
| [`docs/RBAC-AND-CMS-GOVERNANCE.md`](./docs/RBAC-AND-CMS-GOVERNANCE.md) | **مستند ویژه CMS، پنل ادمین و Enterprise RBAC:** تعریف نقش‌های سفارشی، ماتریس دسترسی ۴۲+ قابلیت، جلوگیری از ارتقای دسترسی، الگوهای سازمانی و ممیزی ۲۱گانه |
| [`docs/API-REFERENCE.md`](./docs/API-REFERENCE.md) | مرجع کامل تمام ۲۶ مسیر API (شامل `/api/health`، احراز هویت، صفحه‌بندی، `409 Conflict`، نقش‌ها و فایل‌های عمومی/خصوصی) |
| [`docs/DESIGN-SYSTEM.md`](./docs/DESIGN-SYSTEM.md) | پالت رنگی برند KPRC، اصول شفافیت نوری بالا، تایپوگرافی، بافت گرانج، دسترس‌پذیری و قواعد `Ponytail Ultra` |
| [`docs/DEPLOYMENT-AND-SECURITY.md`](./docs/DEPLOYMENT-AND-SECURITY.md) | راهنمای استقرار، متغیرهای محیطی، بکاپ SQLite، تست‌های E2E، CI و معماری امنیتی و CSP |

---

## معماری کلان در یک نگاه

```mermaid
flowchart LR
  User["کاربران عمومی سایت"] --> NextApp["Next.js 15 App Router<br/>(21 صفحه عمومی)"]
  Admin["مدیران و اپراتورها<br/>(/admin)"] --> AdminAPI["Admin & Auth APIs<br/>(RBAC + CSRF + Session)"]
  User --> PubAPI["Public Forms & Media APIs<br/>(/api/submissions, /api/uploads)"]
  NextApp --> ApiLayer["lib/api.ts + lib/page-headers.ts"]
  ApiLayer --> Repo["lib/cms/repo.ts"]
  AdminAPI --> Repo
  PubAPI --> Repo
  Repo --> SQLite[("data/kprc-cms.sqlite<br/>(10 جدول · WAL)")]
  AdminAPI --> Uploads[("data/uploads/ (عمومی)")]
  PubAPI --> PrivateUploads[("data/private-uploads/ (محرمانه CRM)")]
  AdminAPI --> PrivateUploads
```

---

## پشته فناوری (Tech Stack)

| لایه | فناوری و نسخه |
|---|---|
| فریم‌ورک | Next.js `^15.5.31` (App Router، رندر پویا `force-dynamic`) |
| رابط کاربری | React `19.1.1`، TypeScript `5.9.2`، Tailwind CSS `^4.3.5` (`@tailwindcss/postcss`) |
| دیتابیس | SQLite داخلی از طریق ماژول بومی `node:sqlite` (نیازمند **Node.js 22+**) |
| تست و CI | تست‌های E2E داخلی با `node:test` (`npm test`) و پایپ‌لاین GitHub Actions (`.github/workflows/ci.yml`) |
| ابزارهای کمکی | `clsx`، `tailwind-merge`، تقویم شمسی اختصاصی (`lib/jalali.ts`) |
| فونت و رسانه | فونت داخلی `IRANSansX` (`woff2`/`woff`)، تصاویر استاتیک در `public/images/`، رسانه عمومی CMS در `data/uploads/` و پیوست‌های محرمانه فرم‌ها در `data/private-uploads/` |

---

## راه‌اندازی سریع (Quick Start)

### پیش‌نیازها
- **Node.js 22** یا بالاتر (`engines.node >= 22.0.0` به‌دلیل استفاده از `node:sqlite`)
- **npm 10+**

### نصب، تست و اجرا
```bash
# ۱. نصب وابستگی‌ها
npm ci

# ۲. اجرای محیط توسعه (پورت 3002)
npx next dev -p 3002

# ۳. بررسی تایپ‌ها، بیلد تولید و تست‌های E2E امنیت/CMS
npm run typecheck
npm run build
npm test

# ۴. اجرای سرور تولید روی پورت 3002 (پشت HTTPS؛ پایش سلامت از /api/health)
npx next start -p 3002
```

### ورود اولیه به پنل مدیریت (`/admin`)
در اولین اجرا، اگر دیتابیس `data/kprc-cms.sqlite` خالی باشد، جدول‌ها و یک حساب مدیر ارشد به‌صورت خودکار ساخته می‌شوند:
- اگر `KPRC_ADMIN_USER` و `KPRC_ADMIN_PASSWORD` (`8..128` کاراکتر) در محیط تنظیم شده باشند، از همان مقادیر استفاده می‌شود.
- در غیر این صورت نام کاربری پیش‌فرض `admin` و رمز عبور تصادفی با مجوز فایل `0o600` در `data/.admin-bootstrap.txt` ذخیره می‌شود (با تغییر رمز در بخش «امنیت» پنل، این فایل به‌صورت خودکار حذف می‌گردد).

---

## متغیرهای محیطی

| متغیر | مقدار پیش‌فرض | توضیح |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://kpr-co.com` | دامنه اصلی سایت برای `metadataBase`، `robots.txt` و `sitemap.xml` |
| `KPRC_DATA_DIR` | `./data` | مسیر دلخواه برای دیتابیس SQLite، آپلودهای عمومی و پیوست‌های خصوصی |
| `KPRC_ADMIN_USER` | `admin` | نام کاربری مدیر اولیه هنگام ساخت دیتابیس خالی |
| `KPRC_ADMIN_PASSWORD` | *(تصادفی در `.admin-bootstrap.txt`)* | رمز عبور مدیر اولیه (`8..128` کاراکتر) |
| `KPRC_SECURE_COOKIE` | در `production` برابر `1`، در `development` برابر `0` | کنترل فلگ `Secure` کوکی نشست (برای اجرای `next start` محلی روی HTTP مقدار `0` تنظیم کنید) |
| `NODE_ENV` | `development` / `production` | در حالت `production` سیاست CSP سخت‌گیرانه بدون `'unsafe-eval'` و کوکی `Secure` به‌صورت پیش‌فرض اعمال می‌شود |

---

## ساختار پوشه‌های مخزن

```text
kpr.ir/
├── app/                     # صفحات App Router، لایه‌بندی‌ها، استایل‌ها و ۲۵ مسیر API
│   ├── about/               # introduce، manager-note، routing-basis، certificate، honors
│   ├── admin/               # پنل مدیریت CMS/CRM و admin.css
│   ├── api/                 # auth/، cms/، admin/ (شامل roles/)، submissions/، uploads/
│   ├── auction/             # فهرست و جزئیات مناقصات و مزایدات + فرم ارسال فیش
│   ├── events/              # آرشیو اخبار/رویدادها و صفحه جزئیات خبر
│   ├── jobs/                # فرصت‌های شغلی، جزئیات شغل و ارسال رزومه
│   ├── multi-media/         # گالری نمایشگاهی چندرسانه‌ای
│   ├── phases/              # فازهای عملیاتی و جداول ظرفیت
│   ├── social/              # مسئولیت اجتماعی (CSR)
│   ├── e-service/           # درگاه خدمات الکترونیک
│   ├── invite-companies/    # دعوت از شرکت‌ها و تأمین‌کنندگان
│   ├── survey/              # نظرسنجی مشتریان
│   ├── contact-us/          # تماس با ما و نقشه
│   ├── globals.css          # سیستم طراحی و استایل‌های اصلی
│   └── scales.css           # استایل قاب‌های معماری Scales
├── components/              # ۵۶ ماژول کامپوننت UI، فرم‌ها، اسلایدرها، دیاگرام‌ها و پنل ادمین
│   ├── admin/               # AdminDashboard، RolesPanel، LoginView، SubmissionsPanel، MediaPanel، SecurityPanel، ItemEditorModal، SettingsFormEditor، EnterprisePanels، types
│   └── ui/                  # کامپوننت‌های پایه (scales)
├── lib/                     # لایه داده، تاریخ شمسی، دارایی‌ها، تیتر صفحات و هسته CMS
│   └── cms/                 # db.ts، repo.ts، collections.ts، permissions.ts، auth.ts، uploads.ts
├── public/                  # فونت‌های IRANSansX، تصاویر استاتیک، سیلوئت‌های SVG و app.apk
├── docs/                    # مستندات تخصصی معماری، CMS، API، دیزاین سیستم و استقرار
├── data/                    # (gitignored) دیتابیس kprc-cms.sqlite، uploads/ عمومی و private-uploads/ محرمانه
├── graphify-out/            # گراف AST پروژه و گزارش GRAPH_REPORT.md
├── AGENTS.md / CLAUDE.md    # قواعد حاکمیتی و استانداردهای مهندسی پروژه
└── next.config.ts           # تنظیمات Next.js، external بودن node:sqlite و هدرهای امنیتی CSP
```

---

## قوانین حاکمیتی پروژه

ساختار توسعه این مخزن تابع قواعد مندرج در [`AGENTS.md`](./AGENTS.md)، [`CLAUDE.md`](./CLAUDE.md) و [`.agents/rules/kprc-ui-ux-palette-invariant.md`](./.agents/rules/kprc-ui-ux-palette-invariant.md) است:
- پایبندی به **Ponytail Ultra & YAGNI** (حذف قبل از افزودن و پرهیز از رپرهای تودرتوی اضافی)
- **شفافیت نوری بالا (Luminous High Contrast)** و پرهیز از هاله‌های کدر روی تصاویر
- وفاداری کامل به پالت سبز سازمانی برند KPRC و معماری تک‌زبانه فارسی (`fa-IR` RTL)
