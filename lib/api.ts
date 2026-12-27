import type {
  Auction,
  AuctionType,
  Banner,
  Certificate,
  ContactUsInfo,
  ElectronicService,
  EventItem,
  FooterInfo,
  Honor,
  Job,
  MediaItem,
  Phase,
  PhaseTable,
  SocialResponsibility,
  Status,
} from "./types";
import { listItems, getItem, getSetting } from "./cms/repo";

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : v != null ? String(v) : fallback;
}

function strArr(v: unknown): string[] {
  return Array.isArray(v) ? v.map((x) => String(x)) : [];
}

export async function getBanners(): Promise<Banner[]> {
  return listItems("banners", { activeOnly: true }).map((r) => ({
    id: r.id,
    title: r.title,
    description: r.summary ?? "",
    image: r.image ?? "",
    link: str(r.body.link),
    lang: r.lang,
    priority: r.priority,
    status: r.status as Status,
  }));
}

export type HeroSlideItem = {
  id: string;
  img: string;
  title: [string, string, string?];
  desc: string;
  cta?: { label: string; href: string };
};

export async function getHeroSlides(): Promise<HeroSlideItem[]> {
  return listItems("banners", { activeOnly: true }).map((r) => {
    const accent = str(r.body.accentWord);
    const after = str(r.body.titleAfter);
    const label = str(r.body.ctaLabel);
    const href = str(r.body.link);
    return {
      id: r.id,
      img: r.image ?? "/images/about-us-1.jpg",
      title: [r.title, accent, after],
      desc: r.summary ?? "",
      cta: label && href ? { label, href } : undefined,
    };
  });
}

export type NavLinkItem = {
  title: string;
  href: string;
  children?: { title: string; href: string }[];
};

export type FooterFullInfo = FooterInfo & {
  aboutText?: string;
  quickLinks?: { title: string; href: string }[];
  usefulLinks?: { title: string; href: string }[];
};

export type ContactFullInfo = ContactUsInfo & {
  workingHours?: string;
};

// Editorial policy: electronic services live in footer quick links, not the top bar.
const HEADER_HIDDEN_HREFS = new Set(["/e-service"]);

export async function getNavLinks(): Promise<NavLinkItem[]> {
  return (getSetting<NavLinkItem[]>("nav") ?? []).filter(
    (item) => !HEADER_HIDDEN_HREFS.has(item.href),
  );
}

export async function getFooter(): Promise<FooterFullInfo> {
  const footer =
    getSetting<FooterFullInfo>("footer") ?? {
      id: "footer-fa",
      location: "",
      email: "",
      phones: "",
      firstAddress: null,
      secondAddress: null,
      lang: "fa",
      aboutText: "",
      quickLinks: [],
      usefulLinks: [],
    };
  const quickLinks = [...(footer.quickLinks ?? [])];
  if (!quickLinks.some((l) => l.href === "/e-service")) {
    quickLinks.push({ title: "خدمات الکترونیک", href: "/e-service" });
  }
  const usefulLinks = (footer.usefulLinks ?? []).filter((l) => l.href !== "/e-service");
  return { ...footer, quickLinks, usefulLinks };
}

export async function getContactUs(): Promise<ContactFullInfo> {
  return (
    getSetting<ContactFullInfo>("contact") ?? {
      id: "contact-fa",
      projectAddress: "",
      projectLocation: "35.75525,51.40673",
      email: "",
      phones: [],
      address: "",
      lang: "fa",
      workingHours: "",
    }
  );
}

export async function getPhases(): Promise<Phase[]> {
  return listItems("phases", { activeOnly: true }).map((r) => ({
    id: r.id,
    title: r.title,
    text: r.summary ?? "",
    image: r.image,
    table: (r.body.table as PhaseTable | null) ?? null,
    priority: r.priority,
    lang: r.lang,
    status: r.status as Status,
  }));
}

export async function getMedia(): Promise<MediaItem[]> {
  return listItems("media", { activeOnly: true }).map((r) => ({
    id: r.id,
    title: r.title,
    description: r.summary ?? "",
    image: r.image ?? "",
    lang: r.lang,
    status: r.status as Status,
    createdAt: r.createdAt,
  }));
}

export async function getElectronicServices(): Promise<ElectronicService[]> {
  return listItems("e_services", { activeOnly: true }).map((r) => ({
    id: r.id,
    title: r.title,
    icon: r.image ?? "",
    description: r.summary ?? "",
    link: str(r.body.link),
    items: strArr(r.body.items),
    priority: r.priority,
    lang: r.lang,
    status: r.status as Status,
  }));
}

export async function getCertificates(): Promise<Certificate[]> {
  return listItems("certificates", { activeOnly: true }).map((r) => ({
    id: r.id,
    title: r.title,
    subtitle: r.subtitle ?? "",
    description: r.summary ?? "",
    text: str(r.body.text),
    items: strArr(r.body.items),
    image: r.image ?? "",
    priority: r.priority,
    lang: r.lang,
    status: r.status as Status,
  }));
}

export async function getHonors(): Promise<Honor[]> {
  return listItems("honors", { activeOnly: true }).map((r) => ({
    id: r.id,
    title: r.title,
    text: r.summary ?? "",
    items: strArr(r.body.items),
    image: r.image ?? "",
    priority: r.priority,
    lang: r.lang,
    status: r.status as Status,
  }));
}

export async function getSocialResponsibilities(): Promise<SocialResponsibility[]> {
  return listItems("social", { activeOnly: true }).map((r) => ({
    id: r.id,
    title: r.title,
    icon: r.image ?? "",
    description: r.summary ?? "",
    items: strArr(r.body.items),
    priority: r.priority,
    lang: r.lang,
    status: r.status as Status,
  }));
}

export async function getEvents(): Promise<EventItem[]> {
  return listItems("events", { activeOnly: true, orderByDate: true }).map((r) => ({
    id: r.id,
    title: r.title,
    description: r.summary ?? "",
    image: r.image ?? "",
    content: str(r.body.content),
    isTop: r.isFeatured,
    viewsCount: r.viewsCount,
    lang: r.lang,
    status: r.status as Status,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    eventCategoryId: (r.body.eventCategoryId as string | null) ?? null,
  }));
}

export async function getEvent(id: string): Promise<EventItem | undefined> {
  const r = getItem("events", id);
  if (!r) return undefined;
  return {
    id: r.id,
    title: r.title,
    description: r.summary ?? "",
    image: r.image ?? "",
    content: str(r.body.content),
    isTop: r.isFeatured,
    viewsCount: r.viewsCount,
    lang: r.lang,
    status: r.status as Status,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    eventCategoryId: (r.body.eventCategoryId as string | null) ?? null,
  };
}

export async function getPopularEvents(): Promise<EventItem[]> {
  const events = await getEvents();
  return [...events]
    .sort((a, b) => (b.viewsCount ?? 0) - (a.viewsCount ?? 0) || a.id.localeCompare(b.id))
    .slice(0, 10);
}

export async function getRelatedEvents(current: EventItem, all?: EventItem[]): Promise<EventItem[]> {
  const events = all ?? (await getEvents());
  return events
    .filter((event) => event.eventCategoryId === current.eventCategoryId)
    .slice(0, 3);
}

export async function getJobs(): Promise<Job[]> {
  return listItems("jobs", { activeOnly: true }).map((r) => ({
    id: r.id,
    title: r.title,
    category: str(r.body.category),
    timeType: str(r.body.timeType),
    location: str(r.body.location),
    description: r.summary ?? "",
    content: str(r.body.content),
    priority: r.priority,
    lang: r.lang,
    status: r.status as Status,
    createdAt: r.createdAt,
  }));
}

export async function getJob(id: string): Promise<Job | undefined> {
  const r = getItem("jobs", id);
  if (!r) return undefined;
  return {
    id: r.id,
    title: r.title,
    category: str(r.body.category),
    timeType: str(r.body.timeType),
    location: str(r.body.location),
    description: r.summary ?? "",
    content: str(r.body.content),
    priority: r.priority,
    lang: r.lang,
    status: r.status as Status,
    createdAt: r.createdAt,
  };
}

export async function getAuctions(type?: AuctionType): Promise<Auction[]> {
  return listItems("auctions", { activeOnly: true, orderByDate: true })
    .map((r) => ({
      id: r.id,
      type: (str(r.body.type, "TENDER") as AuctionType),
      content: str(r.body.content),
      subject: r.title,
      number: r.slug ?? "",
      firstAd: (r.body.firstAd as string | null) ?? null,
      secondAd: (r.body.secondAd as string | null) ?? null,
      firstAdFile: (r.body.firstAdFile as string | null) ?? null,
      secondAdFile: (r.body.secondAdFile as string | null) ?? null,
      offerDue: (r.body.offerDue as string | null) ?? null,
      docsSaleEnd: (r.body.docsSaleEnd as string | null) ?? null,
      unit: (str(r.body.unit, "LEGAL") as "LEGAL" | "LOGISTICS"),
      file: (r.body.file as string | null) ?? r.image,
      status: r.status as Status,
      lang: r.lang,
      createdAt: r.createdAt,
    }))
    .filter((item) => !type || item.type === type);
}

export async function getAuction(id: string): Promise<Auction | undefined> {
  const r = getItem("auctions", id);
  if (!r) return undefined;
  return {
    id: r.id,
    type: (str(r.body.type, "TENDER") as AuctionType),
    content: str(r.body.content),
    subject: r.title,
    number: r.slug ?? "",
    firstAd: (r.body.firstAd as string | null) ?? null,
    secondAd: (r.body.secondAd as string | null) ?? null,
    firstAdFile: (r.body.firstAdFile as string | null) ?? null,
    secondAdFile: (r.body.secondAdFile as string | null) ?? null,
    offerDue: (r.body.offerDue as string | null) ?? null,
    docsSaleEnd: (r.body.docsSaleEnd as string | null) ?? null,
    unit: (str(r.body.unit, "LEGAL") as "LEGAL" | "LOGISTICS"),
    file: (r.body.file as string | null) ?? r.image,
    status: r.status as Status,
    lang: r.lang,
    createdAt: r.createdAt,
  };
}

export function parseEditorContent(raw: string | null | undefined) {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as import("./types").EditorContent;
  } catch {
    return null;
  }
}

// --- Newly DB-backed sections (zero hardcoded data anywhere) ---

export async function getAnnouncements() {
  return listItems("announcements", { activeOnly: true }).map((r) => ({
    id: r.id,
    date: r.createdAt,
    tag: r.subtitle ?? "",
    title: r.title,
    excerpt: r.summary ?? "",
    body: strArr(r.body.body),
    eventId: str(r.body.eventId) || r.id,
  }));
}

export async function getSystems() {
  return listItems("systems", { activeOnly: true }).map((r) => ({
    id: r.id,
    name: r.title,
    desc: r.summary ?? "",
    href: str(r.body.href, "/e-service"),
    external: Boolean(r.body.external),
    iconKey: str(r.body.iconKey, "portal"),
  }));
}

export async function getWorkCards() {
  return listItems("work_cards", { activeOnly: true }).map((r) => ({
    id: r.id,
    icon: str(r.body.icon, "clipboardCheck"),
    title: r.title,
    info: r.summary ?? "",
    num: str(r.body.num, "۰۱"),
  }));
}

export async function getValueCards() {
  return listItems("value_cards", { activeOnly: true }).map((r) => ({
    id: r.id,
    title: r.title,
    image: r.image ?? "",
    text: r.summary ?? "",
  }));
}

export async function getCounters() {
  return listItems("counters", { activeOnly: true }).map((r) => ({
    id: r.id,
    icon: str(r.body.icon, "chartGrowth"),
    to: Number(r.body.to ?? 0),
    label: r.title,
  }));
}

export async function getStoryBranches() {
  return listItems("story_branches", { activeOnly: true }).map((r) => ({
    id: r.id,
    num: Number(r.body.num ?? 0),
    label: r.title,
    icon: str(r.body.icon, "experience.svg"),
  }));
}

export async function getIntroduceData() {
  const overview = getSetting<{
    heroImage: string;
    aboutImage: string;
    locationTitle: string;
    locationSub: string;
    subtitle: string;
    lead: string;
    paragraphs: string[];
    feedstockStat: string;
    feedstockUnit: string;
    feedstockText: string;
    exportText: string;
    exportImage: string;
    valueChainImage: string;
    companiesImage: string;
  }>("introduce_overview");

  return {
    overview,
    phases: listItems("intro_phases", { activeOnly: true }).map((r) => ({
      image: r.image ?? "",
      num: str(r.body.num, "01"),
      badge: r.subtitle ?? "",
      title: r.title,
      text: r.summary ?? "",
    })),
    milestones: listItems("intro_milestones", { activeOnly: true }).map((r) => ({
      date: r.subtitle ?? "",
      title: r.title,
      text: r.summary ?? "",
    })),
    identity: listItems("intro_identity", { activeOnly: true }).map((r) => ({
      label: r.title,
      values: strArr(r.body.values),
    })),
  };
}

export async function getRoutingData() {
  const overview = getSetting<{
    heroImage: string;
    heroSubtitle: string;
    visionTitle: string;
    visionPill: string;
    missionTitle: string;
    missionImage: string;
    missionText: string;
  }>("routing_overview");

  return {
    overview,
    pillars: listItems("routing_pillars", { activeOnly: true }).map((r) => ({
      title: r.title,
      text: r.summary ?? "",
    })),
    values: listItems("routing_values", { activeOnly: true }).map((r) => ({
      icon: r.image ?? "",
      title: r.title,
    })),
  };
}

export async function getManagerNoteData() {
  const note = getSetting<{
    heroImage: string;
    portraitImage: string;
    fullName: string;
    shortName: string;
    role: string;
    pullquote: string;
    tags: string[];
    lead: string;
    paragraphs: string[];
    gratitudeText: string;
    groupCompanies: string[];
    highlight: string;
    closing: string;
  }>("manager_note");

  return {
    note,
    pillars: listItems("ceo_pillars", { activeOnly: true }).map((r) => ({
      num: str(r.body.num, "01"),
      title: r.title,
      text: r.summary ?? "",
    })),
  };
}

export async function getSocialFramework() {
  return getSetting<{
    heroImage: string;
    heading: string;
    paragraphs: string[];
    charterBadge: string;
    charterTitle: string;
    charterText: string;
  }>("social_framework");
}

export async function getJobsPageData() {
  const intro = getSetting<{
    heroImage: string;
    sideImage: string;
    heading: string;
    text: string;
  }>("jobs_intro");
  return {
    intro,
    benefits: listItems("job_benefits", { activeOnly: true }).map((r) => r.title),
  };
}

export async function getPageHeaders() {
  const { PAGE_HEADER_DEFAULTS } = await import("./page-headers");
  const raw = getSetting<Partial<typeof PAGE_HEADER_DEFAULTS>>("page_headers") ?? {};
  const merge = <K extends keyof typeof PAGE_HEADER_DEFAULTS>(k: K) => {
    const def = PAGE_HEADER_DEFAULTS[k];
    const over = raw[k];
    if (typeof def === "string") {
      return (typeof over === "string" && over.trim() ? over : def) as (typeof PAGE_HEADER_DEFAULTS)[K];
    }
    return {
      ...(def as Record<string, unknown>),
      ...(over && typeof over === "object" ? (over as Record<string, unknown>) : {}),
    } as (typeof PAGE_HEADER_DEFAULTS)[K];
  };

  return {
    homeNewsEn: merge("homeNewsEn"),
    homeNewsTitle: merge("homeNewsTitle"),
    homeAnnEn: merge("homeAnnEn"),
    homeAnnTitle: merge("homeAnnTitle"),
    introduce: merge("introduce"),
    managerNote: merge("managerNote"),
    routingBasis: merge("routingBasis"),
    certificate: merge("certificate"),
    honors: merge("honors"),
    phases: merge("phases"),
    social: merge("social"),
    events: merge("events"),
    multiMedia: merge("multiMedia"),
    auction: merge("auction"),
    jobs: merge("jobs"),
    inviteCompanies: merge("inviteCompanies"),
    eService: merge("eService"),
    survey: merge("survey"),
    contactUs: merge("contactUs"),
  };
}
