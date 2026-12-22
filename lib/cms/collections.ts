/**
 * Single registry describing every CMS collection stored in data/kprc-cms.sqlite.
 * Used by both backend Route Handlers and the /admin dashboard UI.
 */

export type CollectionKey =
  | "events"
  | "announcements"
  | "auctions"
  | "honors"
  | "certificates"
  | "banners"
  | "media"
  | "phases"
  | "e_services"
  | "social"
  | "jobs"
  | "systems"
  | "work_cards"
  | "value_cards"
  | "counters"
  | "story_branches"
  | "intro_phases"
  | "intro_milestones"
  | "intro_identity"
  | "routing_pillars"
  | "routing_values"
  | "ceo_pillars"
  | "job_benefits";

export type FieldDef = {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "select" | "image" | "file" | "lines" | "json" | "date" | "boolean";
  options?: { value: string; label: string }[];
  dir?: "ltr" | "rtl";
  placeholder?: string;
  target?: "top" | "body";
};

export type CollectionMeta = {
  key: CollectionKey;
  label: string;
  group: "content" | "home" | "pages";
  hasImage?: boolean;
  statuses: { value: string; label: string }[];
  defaultStatus: string;
  fields: FieldDef[];
};

const ACTIVE_STATUSES = [
  { value: "ACTIVE", label: "فعال" },
  { value: "DEACTIVE", label: "غیرفعال" },
];

const AUCTION_STATUSES = [
  { value: "INPROGRESS", label: "در حال انجام" },
  { value: "RENEWED", label: "تجدید شده" },
  { value: "CANCELLED", label: "باطل شده" },
];

export const COLLECTIONS: CollectionMeta[] = [
  {
    key: "events",
    label: "اخبار و رویدادها",
    group: "content",
    hasImage: true,
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان خبر / رویداد", type: "text", target: "top" },
      { key: "summary", label: "خلاصه کوتاه", type: "textarea", target: "top" },
      { key: "image", label: "تصویر شاخص", type: "image", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
      { key: "isFeatured", label: "نمایش ویژه (Is Top)", type: "boolean", target: "top" },
      { key: "createdAt", label: "تاریخ انتشار", type: "date", target: "top" },
      { key: "content", label: "متن کامل (متن یا EditorJS JSON)", type: "textarea", target: "body" },
    ],
  },
  {
    key: "announcements",
    label: "اطلاعیه‌های سازمانی",
    group: "content",
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان اطلاعیه", type: "text", target: "top" },
      { key: "subtitle", label: "برچسب (Tag)", type: "text", target: "top", placeholder: "استراتژیک" },
      { key: "summary", label: "چکیده", type: "textarea", target: "top" },
      { key: "createdAt", label: "تاریخ", type: "date", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
      { key: "body", label: "پاراگراف‌های متن (هر خط یک پاراگراف)", type: "lines", target: "body" },
      { key: "eventId", label: "شناسه رویداد مرتبط (اختیاری)", type: "text", dir: "ltr", target: "body" },
    ],
  },
  {
    key: "auctions",
    label: "مناقصات و مزایدات",
    group: "content",
    statuses: AUCTION_STATUSES,
    defaultStatus: "INPROGRESS",
    fields: [
      { key: "title", label: "موضوع آگهی", type: "text", target: "top" },
      { key: "slug", label: "شماره آگهی", type: "text", dir: "ltr", target: "top" },
      {
        key: "type",
        label: "نوع آگهی",
        type: "select",
        options: [
          { value: "TENDER", label: "مناقصه" },
          { value: "AUCTION", label: "مزایده" },
        ],
        target: "body",
      },
      { key: "status", label: "وضعیت", type: "select", options: AUCTION_STATUSES, target: "top" },
      {
        key: "unit",
        label: "واحد مربوطه",
        type: "select",
        options: [
          { value: "LEGAL", label: "امور حقوقی و پیمان‌ها" },
          { value: "LOGISTICS", label: "تدارکات" },
        ],
        target: "body",
      },
      { key: "firstAd", label: "تاریخ آگهی نوبت اول", type: "date", target: "body" },
      { key: "secondAd", label: "تاریخ آگهی نوبت دوم", type: "date", target: "body" },
      { key: "docsSaleEnd", label: "پایان فروش اسناد", type: "date", target: "body" },
      { key: "offerDue", label: "مهلت تسلیم پیشنهاد", type: "date", target: "body" },
      { key: "file", label: "فایل فرم اعلام آمادگی / تصویر آگهی", type: "file", target: "body" },
      { key: "firstAdFile", label: "لینک/فایل آگهی اول", type: "file", target: "body" },
      { key: "secondAdFile", label: "لینک/فایل آگهی دوم", type: "file", target: "body" },
      { key: "content", label: "شرح آگهی (متن یا EditorJS JSON)", type: "textarea", target: "body" },
    ],
  },
  {
    key: "honors",
    label: "افتخارات و تندیس‌ها",
    group: "content",
    hasImage: true,
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان افتخار / تندیس", type: "text", target: "top" },
      { key: "summary", label: "توضیحات", type: "textarea", target: "top" },
      { key: "image", label: "تصویر تندیس / لوح", type: "image", target: "top" },
      { key: "priority", label: "اولویت نمایش", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
      { key: "items", label: "محورهای تقدیر (هر خط یک مورد)", type: "lines", target: "body" },
    ],
  },
  {
    key: "certificates",
    label: "گواهینامه‌ها و جوایز",
    group: "content",
    hasImage: true,
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان گواهینامه", type: "text", target: "top" },
      { key: "subtitle", label: "زیرعنوان", type: "text", target: "top" },
      { key: "summary", label: "دریافت‌کننده / توضیح کوتاه", type: "text", target: "top" },
      { key: "text", label: "متن کامل", type: "textarea", target: "body" },
      { key: "image", label: "تصویر گواهینامه", type: "image", target: "top" },
      { key: "priority", label: "اولویت نمایش", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
      { key: "items", label: "ارزش‌ها / محورها (هر خط یک مورد)", type: "lines", target: "body" },
    ],
  },
  {
    key: "banners",
    label: "اسلایدر اصلی و بنرها",
    group: "content",
    hasImage: true,
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان اسلاید", type: "text", target: "top" },
      { key: "accentWord", label: "کلمه تأکیدی رنگی در عنوان", type: "text", target: "body" },
      { key: "titleAfter", label: "ادامه عنوان بعد از کلمه تأکیدی", type: "text", target: "body" },
      { key: "summary", label: "توضیح کوتاه", type: "textarea", target: "top" },
      { key: "image", label: "تصویر پس‌زمینه", type: "image", target: "top" },
      { key: "ctaLabel", label: "متن دکمه CTA", type: "text", target: "body" },
      { key: "link", label: "لینک دکمه", type: "text", dir: "ltr", target: "body" },
      { key: "priority", label: "ترتیب نمایش", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "media",
    label: "گالری تصاویر",
    group: "content",
    hasImage: true,
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان تصویر", type: "text", target: "top" },
      { key: "summary", label: "توضیحات", type: "textarea", target: "top" },
      { key: "image", label: "فایل تصویر", type: "image", target: "top" },
      { key: "priority", label: "ترتیب نمایش", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "phases",
    label: "فازهای عملیاتی",
    group: "content",
    hasImage: true,
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان فاز / واحد", type: "text", target: "top" },
      { key: "summary", label: "شرح فاز", type: "textarea", target: "top" },
      { key: "image", label: "تصویر (اختیاری)", type: "image", target: "top" },
      { key: "priority", label: "ترتیب نمایش", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
      { key: "table", label: "داده جدول ظرفیت (JSON)", type: "json", target: "body" },
    ],
  },
  {
    key: "e_services",
    label: "خدمات الکترونیک",
    group: "content",
    hasImage: true,
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان سامانه / خدمت", type: "text", target: "top" },
      { key: "summary", label: "توضیح کوتاه", type: "textarea", target: "top" },
      { key: "image", label: "آیکون / تصویر", type: "image", target: "top" },
      { key: "link", label: "آدرس لینک ورود", type: "text", dir: "ltr", target: "body" },
      { key: "items", label: "الزامات دسترسی (هر خط یک مورد)", type: "lines", target: "body" },
      { key: "priority", label: "ترتیب نمایش", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "social",
    label: "مسئولیت اجتماعی (CSR)",
    group: "content",
    hasImage: true,
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان حوزه", type: "text", target: "top" },
      { key: "summary", label: "توضیح حوزه", type: "textarea", target: "top" },
      { key: "image", label: "آیکون حوزه", type: "image", target: "top" },
      { key: "items", label: "مصادیق و تعهدات (هر خط یک مورد)", type: "lines", target: "body" },
      { key: "priority", label: "ترتیب نمایش", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "jobs",
    label: "فرصت‌های شغلی",
    group: "content",
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان شغلی", type: "text", target: "top" },
      { key: "category", label: "حوزه تخصصی", type: "text", target: "body" },
      { key: "timeType", label: "نوع همکاری", type: "text", target: "body", placeholder: "تمام وقت" },
      { key: "location", label: "محل خدمت", type: "text", target: "body", placeholder: "کنگان" },
      { key: "summary", label: "خلاصه شغل", type: "textarea", target: "top" },
      { key: "content", label: "شرح کامل (متن یا EditorJS JSON)", type: "textarea", target: "body" },
      { key: "priority", label: "ترتیب نمایش", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "systems",
    label: "سامانه‌های صفحه اصلی",
    group: "home",
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "نام سامانه", type: "text", target: "top" },
      { key: "summary", label: "توضیح کوتاه", type: "text", target: "top" },
      { key: "href", label: "لینک", type: "text", dir: "ltr", target: "body" },
      { key: "external", label: "لینک خارجی (تب جدید)", type: "boolean", target: "body" },
      { key: "iconKey", label: "کلید آیکون (rahkaran/chargoon/food/attendance/portal)", type: "text", dir: "ltr", target: "body" },
      { key: "priority", label: "ترتیب", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "work_cards",
    label: "خدمات کارکنان (خانه)",
    group: "home",
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان", type: "text", target: "top" },
      { key: "summary", label: "توضیح", type: "textarea", target: "top" },
      { key: "num", label: "شماره نمایشی", type: "text", target: "body", placeholder: "۰۱" },
      { key: "icon", label: "نام آیکون", type: "text", dir: "ltr", target: "body" },
      { key: "priority", label: "ترتیب", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "value_cards",
    label: "کارت‌های ارزش (خانه)",
    group: "home",
    hasImage: true,
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان", type: "text", target: "top" },
      { key: "summary", label: "متن", type: "textarea", target: "top" },
      { key: "image", label: "تصویر", type: "image", target: "top" },
      { key: "priority", label: "ترتیب", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "counters",
    label: "شمارنده‌های آماری (خانه)",
    group: "home",
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان شاخص", type: "text", target: "top" },
      { key: "to", label: "مقدار عددی", type: "number", target: "body" },
      { key: "icon", label: "نام آیکون", type: "text", dir: "ltr", target: "body" },
      { key: "priority", label: "ترتیب", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "story_branches",
    label: "شاخه‌های «به روایت اعداد»",
    group: "home",
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "برچسب", type: "text", target: "top" },
      { key: "num", label: "عدد", type: "number", target: "body" },
      { key: "icon", label: "نام فایل آیکون در /images/odcc-story/", type: "text", dir: "ltr", target: "body" },
      { key: "priority", label: "ترتیب", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "intro_phases",
    label: "معرفی — فازهای توسعه",
    group: "pages",
    hasImage: true,
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان فاز", type: "text", target: "top" },
      { key: "subtitle", label: "نشان (Badge)", type: "text", target: "top" },
      { key: "summary", label: "شرح", type: "textarea", target: "top" },
      { key: "image", label: "تصویر", type: "image", target: "top" },
      { key: "num", label: "شماره", type: "text", dir: "ltr", target: "body" },
      { key: "priority", label: "ترتیب", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "intro_milestones",
    label: "معرفی — مسیر پروژه",
    group: "pages",
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان مرحله", type: "text", target: "top" },
      { key: "subtitle", label: "تاریخ / برچسب", type: "text", target: "top" },
      { key: "summary", label: "شرح", type: "textarea", target: "top" },
      { key: "priority", label: "ترتیب", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "intro_identity",
    label: "معرفی — شناسنامه سازمانی",
    group: "pages",
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان ردیف", type: "text", target: "top" },
      { key: "values", label: "مقادیر (هر خط یک مورد)", type: "lines", target: "body" },
      { key: "priority", label: "ترتیب", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "routing_pillars",
    label: "ارکان جهت‌ساز — ۶ رکن تعالی",
    group: "pages",
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان رکن", type: "text", target: "top" },
      { key: "summary", label: "توضیح", type: "textarea", target: "top" },
      { key: "priority", label: "ترتیب", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "routing_values",
    label: "ارکان جهت‌ساز — ارزش‌های سازمان",
    group: "pages",
    hasImage: true,
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان ارزش", type: "text", target: "top" },
      { key: "image", label: "آیکون SVG", type: "image", target: "top" },
      { key: "priority", label: "ترتیب", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "ceo_pillars",
    label: "پیام مدیرعامل — محورهای راهبردی",
    group: "pages",
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "عنوان محور", type: "text", target: "top" },
      { key: "summary", label: "توضیح", type: "textarea", target: "top" },
      { key: "num", label: "شماره", type: "text", dir: "ltr", target: "body" },
      { key: "priority", label: "ترتیب", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
  {
    key: "job_benefits",
    label: "فرصت‌های شغلی — مزایای همکاری",
    group: "pages",
    statuses: ACTIVE_STATUSES,
    defaultStatus: "ACTIVE",
    fields: [
      { key: "title", label: "متن مزیت", type: "text", target: "top" },
      { key: "priority", label: "ترتیب", type: "number", target: "top" },
      { key: "status", label: "وضعیت", type: "select", options: ACTIVE_STATUSES, target: "top" },
    ],
  },
];

export const COLLECTION_MAP = new Map<CollectionKey, CollectionMeta>(
  COLLECTIONS.map((c) => [c.key, c]),
);

export function isValidCollection(key: string): key is CollectionKey {
  return COLLECTION_MAP.has(key as CollectionKey);
}

export const SETTING_LABELS: Record<string, string> = {
  page_headers: "تیترها و بنرهای همه صفحات",
  footer: "فوتر و لینک‌های پایین صفحه",
  contact: "اطلاعات تماس و موقعیت مکانی",
  nav: "منوی ناوبری هدر",
  manager_note: "متن کامل پیام مدیرعامل",
  introduce_overview: "متن‌های صفحه معرفی شرکت",
  routing_overview: "چشم‌انداز و مأموریت (ارکان جهت‌ساز)",
  social_framework: "نظام‌نامه مسئولیت اجتماعی",
  jobs_intro: "سرآغاز صفحه فرصت‌های شغلی",
};

export const FORM_TYPE_LABELS: Record<string, string> = {
  contact: "پیام تماس با ما",
  survey: "نظرسنجی مشتریان",
  resume: "ارسال رزومه",
  invite_company: "دعوت از شرکت‌ها",
  auction_bid: "فیش مناقصه / مزایده",
};
