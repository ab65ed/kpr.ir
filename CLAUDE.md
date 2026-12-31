# CLAUDE.md — KPRC Portal Governance

این فایل قواعد اجباری پروژه **پتروپالایش کنگان (KPRC)** را برای کلیه ایجنت‌ها تعریف می‌کند.

## Core Non-Negotiable Directives

1. **Unconditional Ponytail Ultra & Lazy Coding (`YAGNI`):**
   - بدون پرسش و بدون هیچ‌گونه مذاکره‌ای، در تمام تغییرات از اصل **Ponytail Ultra** و **YAGNI** پیروی شود: حذف قبل از افزودن، عدم ایجاد باکس‌ها و کانتینرهای تودرتوی اضافی، استفاده مجدد از کامپوننت‌های موجود و کوتاه‌ترین Diff ریشه‌ای.

2. **UI/UX Visual Excellence & Luminous Contrast First (Career-Critical Mandate):**
   - جذابیت بصری، شفافیت نوری بالا (حذف کامل کدری و هاله‌های سبز کدر روی تصاویر)، پرستیژ مدرن و کیفیت UI/UX در تراز سازمانی همواره و بدون مذاکره **در رأس کار این ایجنت و تمامی ایجنت‌های دیگر** قرار دارد.
   - تمام قوانین طراحی در `.agents/rules/kprc-ui-ux-palette-invariant.md` و `Obsidian Vault/Memory/Frontend Design Standards.md` لازم‌الاجرا هستند.

3. **Strict Brand Palette Fidelity:**
   - وفاداری مطلق و حرفه‌ای به پالت سبز سازمانی برند KPRC (`#002A10`, `#003413`, `#094C22`, `#189748`, `#52D985`, `#6EE7B7`) روی سطوح درخشان (`#FAFCFB`, `#F2F6F4`, `#FFFFFF`).

4. **Graphify AST Foundation & Continuous Sync:**
   - تمامی ایجنت‌ها گراف پروژه (`graphify-out/graph.json` و `/config/Storage/Obsidian Vault/Code Graph/KPRC`) را همواره به‌روز نگه داشته و آن را در کنار Laya و مستندات Obsidian مبنای تصمیم‌گیری قرار دهند.

5. **Mandatory Laya UI/UX Scoring in Every Request:**
   - بررسی UI/UX پروژه توسط `apexlaya` (`laya_system_one_decide`) بر پایه معیارهای توافق‌شده (`ui_ux_clarity`, `palette_fidelity`, `ponytail_yagni`, `cohesion`) و ارائه کارنامه نمره‌دهی Laya در همه درخواست‌ها الزامی و غیرقابل مذاکره است.

6. **Persian-Only RTL Architecture (`YAGNI`):**
   - پروژه به‌صورت تک‌زبانه فارسی (`fa-IR` RTL خالص) و بدون لایه دوزبانه‌سازی (`i18n` / `locale`) با رندر پویا (`force-dynamic`) روی دیتابیس داخلی `node:sqlite` (`lib/cms/*`) نگهداری می‌شود تا تغییرات پنل مدیریت بلافاصله اعمال شوند و کمینه پیچیدگی حفظ گردد.
