# KPRC Project Agent Instructions (`AGENTS.md`)

این پروژه (**پتروپالایش کنگان — KPRC**) با **Next.js 15 App Router**, **React 19** و **TypeScript** ساخته شده و مرجع واحد مستندات و گراف آن در Obsidian Vault (`Projects/KPRC-Master-Documentation-and-Design-System.md` و `Code Graph/KPRC/graph.canvas`) نگهداری می‌شود.

## الزامات غیرقابل مذاکره و بدون استثنا (برای ایجنت اصلی و تمامی ساب‌ایجنت‌ها)

1. **استفاده بی‌قیدوشرط از `Ponytail Ultra` و کدزنی تنبل (`YAGNI`):**
   - بدون پرسش و بدون هیچ‌گونه مذاکره، در تمام تسک‌ها **Ponytail Ultra** و **YAGNI** حاکم است: حذف قبل از افزودن (`Deletion before addition`)، ممنوعیت ایجاد باکس‌ها و رپرهای تودرتوی اضافی، استفاده اجباری از کامپوننت‌های مشترک (`TextInput`, `Select`, `UploadBox`, `SubmitButton`, `PageHero`, `SectionTitle`) و انتخاب کوتاه‌ترین مسیر ریشه‌ای.

2. **اولویت مطلق UI/UX و شفافیت نوری بالا (Luminous High Contrast — بدون کدری):**
   - کیفیت UI/UX، پرستیژ اجرایی و جذابیت بصری فاخر همواره بدون مذاکره در رأس اولویت‌های این ایجنت و تمام ساب‌ایجنت‌ها (`frontend-developer`, `ui-review`, `code-reviewer`, `react-reviewer`, `a11y-architect`, `planner`) قرار دارد.
   - **رفع کامل کدری:** انداختن هاله‌های تیره/سبز کدر بر روی تصاویر ممنوع است؛ روی تصاویر صرفاً گرادینت خنثی جهت‌دار برای حفظ شفافیت عکس و خوانایی متن به‌کار رود و محتوا روی سطوح سفید درخشان (`#FFFFFF` / `#FAFCFB`) با تضادهای بصری تمیز نمایش داده شود.

3. **وفاداری ۱۰۰٪ حرفه‌ای به پالت رنگی برند KPRC:**
   - تنها پالت مجاز پروژه، طیف سبز اصیل برند KPRC (`#002A10`, `#003413`, `#094C22`, `#189748`, `#52D985`, `#6EE7B7`) در کنار سطوح درخشان خنثی (`#FAFCFB`, `#F2F6F4`, `#FFFFFF`, `#141414`) است.

4. **گراف `graphify` به‌عنوان مبنای تصمیم‌گیری + همگام‌سازی خودکار:**
   - تمام ایجنت‌ها پیش از تصمیم‌گیری معماری، گراف AST پروژه در `/config/Storage/project/kprc/graphify-out/graph.json` (`GRAPH_REPORT.md`) را مبنای کار خود (در ترکیب با Laya و Obsidian) قرار دهند و پس از هر تغییر کد دستور زیر را اجرا کنند:
     `graphify update /config/Storage/project/kprc && graphify export obsidian --graph /config/Storage/project/kprc/graphify-out/graph.json --dir "/config/Storage/Obsidian Vault/Code Graph/KPRC"`

5. **ارزیابی و نمره‌دهی اجباری UI/UX توسط Laya System-1 در همه ریکوست‌ها:**
   - در پایان **هر درخواست**، ارزیابی صریح از طریق `apexlaya` (`laya_system_one_decide`) بر پایه معیارهای توافق‌شده (`ui_ux_clarity`, `palette_fidelity`, `ponytail_yagni`, `cohesion`) انجام شده و کارنامه امتیازدهی لایا در گزارش نهایی درج می‌شود.

6. **حفظ قراردادها و راستی‌آزمایی:**
   - معماری تک‌زبانه فارسی (`fa-IR` RTL خالص؛ بدون لایه `i18n`/`locale` بر اساس `Ponytail Ultra YAGNI`) و حفظ قراردادهای `lib/api.ts` و هسته CMS مبتنی بر `node:sqlite` (`lib/cms/*`، رندر پویا `force-dynamic`) به همراه راستی‌آزمایی `npx tsc --noEmit`، `npm run build` و سرور محلی (`http://localhost:3002`).
