# معماری فنی پروژه (Architecture)

این سند ساختار کامل لایه‌های کد، مسیرهای App Router، جریان داده، کامپوننت‌ها و مرز میان بخش‌های متصل به CMS و بخش‌های استاتیک پروژه **پتروپالایش کنگان (KPRC)** را مستند می‌کند.

---

## ۱. الگوی رندر و جریان داده

تمام صفحات عمومی و مسیرهای API پروژه با `export const dynamic = "force-dynamic"` اجرا می‌شوند تا هر تغییری در پنل `/admin` بدون نیاز به بیلد مجدد، بلافاصله در پاسخ سرور منعکس شود.

```mermaid
sequenceDiagram
  participant B as مرورگر کاربر
  participant P as Server Component (app/**/page.tsx)
  participant A as lib/api.ts
  participant R as lib/cms/repo.ts
  participant D as SQLite (data/kprc-cms.sqlite)

  B->>P: درخواست صفحه (SSR)
  P->>A: Promise.all([getEvents(), getPageHeaders(), ...])
  A->>R: listItems() / getItem() / getSetting()
  R->>D: کوئری همزمان (node:sqlite WAL)
  D-->>R: رکوردهای فعال (deleted_at IS NULL)
  R-->>A: آبجکت‌های تایپ‌شده (ContentRecord)
  A-->>P: مدل‌های دامنه (lib/types.ts)
  P-->>B: HTML رندرشده RTL (fa-IR)
```

---

## ۲. نقشه کامل صفحات و مسیرها (`app/`)

### الف) صفحات عمومی (۲۱ صفحه)

| مسیر | فایل | منابع داده CMS | توضیح |
|---|---|---|---|
| `/` | `app/page.tsx` | `banners`، `manager_note`، `events`، `announcements`، `systems`، `story_branches`، `work_cards`، `value_cards`، `counters`، `page_headers` | صفحه اصلی شامل ۱۰ سکشن پویا |
| `/about/introduce` | `app/about/introduce/page.tsx` | `introduce_overview`، `intro_phases`، `intro_milestones`، `intro_identity`، `page_headers.introduce` | معرفی مجتمع، فازهای توسعه، مسیر پیشرفت، شناسنامه، نمودار سهامداران، ساختار گروه و نقشه |
| `/about/manager-note` | `app/about/manager-note/page.tsx` | `manager_note`، `ceo_pillars`، `page_headers.managerNote` | متن کامل پیام مدیرعامل و محورهای راهبردی |
| `/about/routing-basis` | `app/about/routing-basis/page.tsx` | `routing_overview`، `routing_pillars`، `routing_values`، `page_headers.routingBasis` | چشم‌انداز، مأموریت، ۶ رکن تعالی و ارزش‌ها |
| `/about/certificate` | `app/about/certificate/page.tsx` | `certificates`، `page_headers.certificate` | اسلایدر و فهرست گواهینامه‌های بین‌المللی |
| `/about/honors` | `app/about/honors/page.tsx` | `honors`، `page_headers.honors` | ویترین اسلایدی و گرید تندیس‌ها و افتخارات |
| `/phases` | `app/phases/page.tsx` | `phases`، `page_headers.phases` | فازهای عملیاتی، نوارهای پیشرفت و جداول ظرفیت |
| `/social` | `app/social/page.tsx` | `social`، `social_framework`، `page_headers.social` | منشور و تب‌های مسئولیت اجتماعی (CSR) |
| `/events` | `app/events/page.tsx` | `events`، `page_headers.events` | خبر ویژه، فیلتر آرشیو ماهانه شمسی (`?month=`) و صفحه‌بندی (`?page=`) |
| `/events/[id]` | `app/events/[id]/page.tsx` | `events`، `page_headers.events` | گزارش کامل خبر (`RichText`)، گالری تصاویر داخل متن، اخبار مرتبط و آرشیو ماهانه |
| `/multi-media` | `app/multi-media/page.tsx` | `media`، `page_headers.multiMedia` | گالری نمایشگاهی (استیج تمام‌عرض + نوار فیلم + گرید بنتو ۱۲ ستونه + لایت‌باکس زوم ۲×) |
| `/auction` | `app/auction/page.tsx` | `auctions`، `page_headers.auction` | تابلوی تفکیک‌شده مناقصات و مزایدات (جدول دسکتاپ + کارت موبایل + پیش‌نمایش شرح) |
| `/auction/[id]` | `app/auction/[id]/page.tsx` | `auctions`، `page_headers.auction` | جزئیات آگهی، اسناد نوبت اول/دوم و فرم ثبت فیش واریزی (`AuctionBidForm`) |
| `/jobs` | `app/jobs/page.tsx` | `jobs`، `jobs_intro`، `job_benefits`، `page_headers.jobs` | بخش «Steel Plate» فرهنگ همکاری، مزایا و گرید فرصت‌های شغلی |
| `/jobs/[id]` | `app/jobs/[id]/page.tsx` | `jobs` | جزئیات موقعیت شغلی و شغل‌های مرتبط |
| `/jobs/[id]/send-cv` | `app/jobs/[id]/send-cv/page.tsx` | `jobs` | فرم ارسال رزومه اختصاصی برای موقعیت شغلی |
| `/invite-companies` | `app/invite-companies/page.tsx` | `page_headers.inviteCompanies` | فرم ثبت‌نام و ارزیابی کیفی تأمین‌کنندگان و پیمانکاران |
| `/e-service` | `app/e-service/page.tsx` | `e_services`، `page_headers.eService` | درگاه‌های خدمات الکترونیک و سامانه‌های کارکنان |
| `/survey` | `app/survey/page.tsx` | `page_headers.survey` | فرم نظرسنجی مشتریان و ذی‌نفعان |
| `/contact-us` | `app/contact-us/page.tsx` | `contact`، `page_headers.contactUs` | اطلاعات تماس، نقشه OpenStreetMap و فرم تماس با ما |
| `/admin` | `app/admin/page.tsx` | تمام جداول SQLite از طریق `/api/admin/*` | داشبورد مدیریت محتوا، فرم‌ها، رسانه، سطل زباله، ممیزی، کاربران و تعریف نقش‌های سفارشی RBAC (جزئیات در [`docs/RBAC-AND-CMS-GOVERNANCE.md`](./RBAC-AND-CMS-GOVERNANCE.md)) |

### ب) فایل‌های زیرساختی و سئو (`app/`)
- `app/layout.tsx`: ریشه HTML با `lang="fa-IR"`، `dir="rtl"`، متادیتای OpenGraph، استایل‌های `globals.css`/`scales.css` و `GrungeTextureProvider`.
- `app/admin/layout.tsx`: لایه‌بندی ایزوله پنل مدیریت با استایل اختصاصی `app/admin/admin.css` (بدون هدر/فوتر عمومی).
- `app/not-found.tsx`: صفحه خطای ۴۰۴ اختصاصی.
- `app/robots.ts` و `app/sitemap.ts`: تولید پویای `robots.txt` و `sitemap.xml` بر مبنای `lib/site.ts`.

---

## ۳. فهرست کامپوننت‌ها (`components/`)

### الف) پوسته و ناوبری
- `PageShell.tsx`: پوسته مشترک صفحات عمومی؛ `nav`، `footer` و `contact` را از CMS می‌خواند و `Header`، لینک پرش به محتوا (`skip-link`)، مسیر راهنما (`breadcrumbs`) و `Footer` را رندر می‌کند.
- `Header.tsx`: نوار ناوبری دسکتاپ با منوهای کشویی (Hover + Click Pin + کلید `Escape`) و کشوی موبایل با focus-trap.
- `Footer.tsx`: فوتر ۴ ستونه شامل معرفی شرکت، دسترسی سریع، لینک‌های مفید و اطلاعات تماس (آدرس‌ها، تلفن‌ها و ایمیل).
- `BrandLockup.tsx`: قفل بصری لوگو و نام فارسی/انگلیسی برند در دو نسخه `dark` و `light`.
- `PageHero.tsx` و `SectionTitle.tsx`: بنر استاندارد بالای صفحات داخلی و تیتر مشترک سکشن‌ها.
- `BackTop.tsx` و `BackButton.tsx`: دکمه بازگشت به بالا و بازگشت به صفحه قبل.

### ب) پریمیتیوهای مشترک فرم و بازخورد
- `FormField.tsx`، `TextInput.tsx`، `Select.tsx`، `UploadBox.tsx`، `SubmitButton.tsx`، `Toast.tsx`: کامپوننت‌های استاندارد و یکپارچه برای تمام فرم‌های سایت.
- فرم‌های عملیاتی متصل به `/api/submissions`:
  - `ContactForm.tsx` (تماس با ما)
  - `SurveyForm.tsx` (نظرسنجی)
  - `SendCvForm.tsx` (ارسال رزومه)
  - `InviteCompaniesForm.tsx` (دعوت از شرکت‌ها)
  - `AuctionBidForm.tsx` (ارسال مشخصات و فیش مناقصه/مزایده همراه با `auctionId`، `auctionNumber` و `auctionSubject`)

### پ) اسلایدرها، گالری و نمایش محتوا
- `HeroSlider.tsx`: اسلایدر تمام‌عرض صفحه اصلی با crossfade، توقف هنگام هاور/فوکوس و پشتیبانی از `prefers-reduced-motion`.
- `NewsSlider.tsx`: اسلایدر سه‌بعدی (3D Coverflow) اخبار صفحه اصلی با پشتیبانی از کشیدن (Swipe) و کیبورد.
- `MediaGalleryClient.tsx`: نمایشگاه سه‌بخشی گالری `/multi-media` (استیج + فیلم‌استریپ، گرید بنتو و لایت‌باکس زوم ۲× با دانلود).
- `CertificateSlider.tsx` و `HonorsSlider.tsx`: اسلایدر گواهینامه‌ها و ویترین تندیس‌ها.
- `AuctionBoard.tsx`: تابلوی مناقصات و مزایدات با تب‌بندی دسترس‌پذیر، جدول دسکتاپ، کارت موبایل و مودال شرح آگهی.
- `JobCard.tsx`، `SocialTabs.tsx`، `RichText.tsx` (پشتیبانی از متن ساده و بلوک‌های EditorJS)، `CounterBand.tsx`، `EagerSection.tsx`، `EagerReveal.tsx`، `SystemCards.tsx`، `OdccStorySection.tsx`، `PhaseBarsWrap.tsx`، `IdentityDossier.tsx`، `QuoteMark.tsx`.

### ت) گرافیک، بافت و آیکون‌ها
- `GrungeTexture.tsx`: تولید رویه‌ای (Procedural Canvas) بافت نقطه‌ای گرانج با بذر ثابت (`seed=7`) و تزریق آن به متغیرهای CSS.
- `Icon.tsx` و `icons-data.ts`: مجموعه آیکون‌های SVG درونی (بدون وابستگی به فونت آیکون خارجی).
- `ScalesFrame.tsx`، `ManagerNoteShowcase.tsx`، `ui/scales.tsx`: قاب‌های معماری هاشورخورده برای پرتره مدیرعامل (صفحه اصلی و صفحه پیام)، گواهینامه‌ها و تندیس‌ها.
- `MapBox.tsx`: امبد نقشه OpenStreetMap در صفحه تماس با ما.

### ث) دیاگرام‌های اختصاصی (ثابت در کد)
> بخش‌های زیر به‌صورت آگاهانه و طبق تصمیم معماری، ثابت در کد نگهداری می‌شوند:
- `ShareholderDiagram.tsx`: نمودار تعاملی ترکیب سهامداران شرکت در صفحه معرفی.
- `GroupStructureDiagram.tsx`: دیاگرام ساختار گروه در صفحه معرفی.
- `IntroMapPanel.tsx`: نقشه جغرافیایی موقعیت مجتمع کنگان در صفحه معرفی.

### ج) کامپوننت‌های پنل مدیریت (`components/admin/`)
- `AdminDashboard.tsx`: پوسته اصلی داشبورد شامل ناوبری سایدبار، نمای کلی آماری و جداول CRUD برای ۲۳ کلکسیون.
- `LoginView.tsx`: صفحه احراز هویت مدیران.
- `ItemEditorModal.tsx`: مودال ویرایشگر پویا برای ۲۳ کلکسیون محتوایی.
- `SubmissionsPanel.tsx`: صندوق فرم‌های ارسالی (`SubmissionsPanel`) و مودال جزئیات با لینک دانلود چندپیوسته محافظت‌شده (`SubmissionDetailModal`) منطبق با RBAC هر نقش.
- `MediaPanel.tsx`: کتابخانه رسانه با پشتیبانی Drag & Drop و کپی لینک.
- `SecurityPanel.tsx`: فرم تغییر رمز عبور کاربر جاری.
- `SettingsFormEditor.tsx`: ویرایشگر فرم‌محور (به‌همراه سوئیچ حالت JSON پیشرفته) برای ۹ بخش تنظیمات سایت.
- `RolesPanel.tsx`: مدیریت نقش‌های پیش‌فرض و سفارشی با ماتریس سطوح دسترسی ۳سطحی برای ۲۳ کلکسیون، ۹ تنظیم، ۵ فرم CRM و قابلیت‌های سیستمی.
- `EnterprisePanels.tsx`: پنل‌های سطل زباله (`TrashPanel`)، گزارش ممیزی (`AuditPanel`) و مدیریت کاربران (`UsersPanel`).
- `types.ts`: تایپ‌ها، برچسب‌ها و توابع کمکی مشترک پنل مدیریت.

---

## ۴. لایه منطق و ابزارها (`lib/`)

| فایل | مسئولیت |
|---|---|
| `lib/api.ts` | رابط خواندن داده برای صفحات Next.js (تبدیل رکوردهای SQLite به مدل‌های دامنه و ترکیب با `page-headers`) |
| `lib/types.ts` | تایپ‌های TypeScript برای تمام موجودیت‌های سایت (`EventItem`، `Auction`، `Job`، `Honor`، `Certificate`، `EditorContent` و …) |
| `lib/page-headers.ts` | رجیستری و مقادیر پیش‌فرض تیتر، زیرعنوان، برچسب انگلیسی و تصویر بنر ۱۵ صفحه + تیترهای خانه |
| `lib/assets.ts` | تابع `asset()` برای نرمال‌سازی آدرس تصاویر (محلی `/images/...`، آپلود `/api/uploads/...` یا لینک‌های قدیمی S3) |
| `lib/jalali.ts` | تبدیل تاریخ میلادی/ISO به تاریخ شمسی کوتاه، کامل، عددی و کلید ماه (`YYYY-MM`) |
| `lib/site.ts` | دامنه کانونیکال سایت (`NEXT_PUBLIC_SITE_URL`) |
| `lib/utils.ts` | تابع کمکی `cn()` مبتنی بر `clsx` و `tailwind-merge` |
| `lib/cms/*` | هسته دیتابیس SQLite (`db.ts`)، مخزن کوئری‌ها (`repo.ts`)، رجیستری ۲۳ کلکسیون (`collections.ts`)، موتور مجوزهای Enterprise RBAC (`permissions.ts`، `auth.ts`) و مدیریت آپلودهای عمومی/خصوصی (`uploads.ts`) |
