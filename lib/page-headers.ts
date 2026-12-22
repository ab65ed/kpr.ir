/**
 * Client-safe registry of editable PageHero & SectionTitle texts across all KPRC routes.
 * Stored under site_settings["page_headers"]; defaults apply whenever a key is unset.
 */
export type PageHeaderEntry = {
  title: string;
  subtitle?: string;
  en?: string;
  image?: string;
  sectionTitle?: string;
};

export type PageHeadersMap = {
  homeNewsEn: string;
  homeNewsTitle: string;
  homeAnnEn: string;
  homeAnnTitle: string;
  introduce: PageHeaderEntry;
  managerNote: PageHeaderEntry;
  routingBasis: PageHeaderEntry;
  certificate: PageHeaderEntry;
  honors: PageHeaderEntry;
  phases: PageHeaderEntry;
  social: PageHeaderEntry;
  events: PageHeaderEntry;
  multiMedia: PageHeaderEntry;
  auction: PageHeaderEntry;
  jobs: PageHeaderEntry;
  inviteCompanies: PageHeaderEntry;
  eService: PageHeaderEntry;
  survey: PageHeaderEntry;
  contactUs: PageHeaderEntry;
};

export const PAGE_HEADER_DEFAULTS: PageHeadersMap = {
  homeNewsEn: "Latest News",
  homeNewsTitle: "اخبار شرکت پتروپالایش کنگان",
  homeAnnEn: "Organizational Announcements",
  homeAnnTitle: "اطلاعیه‌های سازمانی",
  introduce: {
    title: "معرفی شرکت",
    subtitle: "شناخت جامع مجتمع پتروپالایش کنگان، فازهای توسعه، مسیر پیشرفت و شناسنامه سازمانی",
    en: "About Us",
    image: "/images/introduce-banner.jpg",
  },
  managerNote: {
    title: "پیام مدیرعامل",
    subtitle: "سخن مدیرعامل با سرمایه انسانی، ذی‌نفعان و همراهان شرکت پتروپالایش کنگان",
    en: "CEO's Executive Message",
    image: "/images/manager.png",
  },
  routingBasis: {
    title: "ارکان جهت‌ساز",
    subtitle: "چشم‌انداز، مأموریت، شش رکن تعالی و ارزش‌های بنیادین شرکت پتروپالایش کنگان",
    en: "Corporate Pillars",
    image: "/images/routing-banner.png",
  },
  certificate: {
    title: "گواهینامه‌ها و جوایز",
    subtitle: "گواهینامه‌های بین‌المللی مدیریت کیفیت، ایمنی، بهداشت و محیط زیست",
    en: "Certificates",
    image: "/images/certificate-banner.png",
  },
  honors: {
    title: "افتخارات",
    subtitle: "گنجینه تندیس‌ها، لوح‌های تقدیر و افتخارات ملی و صنعتی شرکت پتروپالایش کنگان",
    en: "Honors & Awards",
    image: "/images/certificate-banner.png",
    sectionTitle: "تندیس‌های دریافتی شرکت پتروپالایش کنگان",
  },
  phases: {
    title: "فازهای عملیاتی",
    subtitle: "زنجیره ارزش بازیابی اتان از فاز ۱۲ پارس جنوبی و زیرساخت تأمین یوتیلیتی مجتمع پتروپالایش کنگان",
    en: "Operational Phases",
    image: "/images/phases.png",
    sectionTitle: "ساختار و ظرفیت فازهای عملیاتی مجتمع",
  },
  social: {
    title: "مسئولیت اجتماعی",
    subtitle: "تعهد پایدار پتروپالایش کنگان به جامعه محلی، محیط زیست و توسعه متوازن منطقه",
    en: "Social Responsibility",
    image: "/images/social.png",
    sectionTitle: "اطلاعات پایه حوزه CSR شرکت پتروپالایش کنگان",
  },
  events: {
    title: "رویدادهای پتروپالایش کنگان",
    subtitle: "تازه‌ترین اخبار، دستاوردهای عملیاتی و رویدادهای رسمی شرکت پتروپالایش کنگان",
    en: "KPRC NEWSROOM & EVENTS",
    image: "/images/events.png",
  },
  multiMedia: {
    title: "چندرسانه‌ای و گالری",
    subtitle: "مجموعه تصاویر مجتمع، رویدادها و دستاوردهای پتروپالایش کنگان",
    en: "Gallery",
    image: "/images/multimedia.png",
    sectionTitle: "آرشیو تصاویر مجتمع",
  },
  auction: {
    title: "مناقصات و مزایدات",
    subtitle: "فهرست آگهی‌های رسمی مناقصه و مزایده شرکت پتروپالایش کنگان",
    en: "Tenders & Auctions",
    image: "/images/phases.png",
    sectionTitle: "فهرست رسمی مناقصات و مزایدات",
  },
  jobs: {
    title: "همکاری با پتروپالایش کنگان",
    subtitle: "همراه هم به سوی پیشرفت، تخصص‌گرایی و رشد پایدار",
    en: "Careers",
    image: "/images/jobs-banner-1.png",
    sectionTitle: "فرصت‌های شغلی شرکت پتروپالایش کنگان",
  },
  inviteCompanies: {
    title: "دعوت از شرکت‌ها",
    subtitle: "فرآیند ثبت‌نام و ارزیابی کیفی پیمانکاران و تأمین‌کنندگان",
    en: "Vendor Registration",
    image: "/images/companies.jpg",
  },
  eService: {
    title: "خدمات الکترونیک",
    subtitle: "کارمندان شرکت پتروپالایش کنگان از راه‌های زیر به سامانه‌ها و اطلاعات سازمانی خود دسترسی خواهند داشت",
    en: "E-Services",
    image: "/images/e-service.png",
    sectionTitle: "الزامات دسترسی به حساب کاربری",
  },
  survey: {
    title: "نظرسنجی رضایت مشتریان",
    subtitle: "ارزیابی کیفیت محصولات، زمان تحویل و خدمات بازرگانی شرکت پتروپالایش کنگان",
    en: "Customer Survey",
    image: "/images/survey.jpg",
  },
  contactUs: {
    title: "با پتروپالایش کنگان در تماس باشید",
    subtitle: "درگاه رسمی ارتباط مستقیم با دفتر مرکزی تهران، مجتمع عملیاتی کنگان و روابط عمومی شرکت",
    en: "Contact Us",
    image: "/images/e-service.png",
  },
};

export const PAGE_HEADER_LABELS: { key: keyof Omit<PageHeadersMap, "homeNewsEn" | "homeNewsTitle" | "homeAnnEn" | "homeAnnTitle">; label: string }[] = [
  { key: "introduce", label: "معرفی شرکت (/about/introduce)" },
  { key: "managerNote", label: "پیام مدیرعامل (/about/manager-note)" },
  { key: "routingBasis", label: "ارکان جهت‌ساز (/about/routing-basis)" },
  { key: "certificate", label: "گواهینامه‌ها و جوایز (/about/certificate)" },
  { key: "honors", label: "افتخارات (/about/honors)" },
  { key: "phases", label: "فازهای عملیاتی (/phases)" },
  { key: "social", label: "مسئولیت اجتماعی (/social)" },
  { key: "events", label: "اخبار و رویدادها (/events)" },
  { key: "multiMedia", label: "چندرسانه‌ای و گالری (/multi-media)" },
  { key: "auction", label: "مناقصات و مزایدات (/auction)" },
  { key: "jobs", label: "فرصت‌های شغلی (/jobs)" },
  { key: "inviteCompanies", label: "دعوت از شرکت‌ها (/invite-companies)" },
  { key: "eService", label: "خدمات الکترونیک (/e-service)" },
  { key: "survey", label: "نظرسنجی مشتریان (/survey)" },
  { key: "contactUs", label: "تماس با ما (/contact-us)" },
];
