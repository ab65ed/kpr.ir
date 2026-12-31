import {
  COLLECTIONS,
  SETTING_LABELS,
  type CollectionKey,
} from "./collections";

export type AccessLevel = "none" | "view" | "manage";
export type MediaAccess = "none" | "view" | "upload" | "manage";
export type TrashAccess = "none" | "view" | "restore" | "purge";

export const ALL_SUBMISSION_TYPES = [
  "contact",
  "survey",
  "resume",
  "invite_company",
  "auction_bid",
] as const;

export type SubmissionType = (typeof ALL_SUBMISSION_TYPES)[number];

export const ALL_SETTING_KEYS = Object.keys(SETTING_LABELS);

export type RolePermissions = {
  isSuperAdmin?: boolean;
  collections: Partial<Record<CollectionKey, AccessLevel>>;
  settings: Partial<Record<string, AccessLevel>>;
  submissions: Partial<Record<SubmissionType, AccessLevel>>;
  media: MediaAccess;
  trash: TrashAccess;
  audit: boolean;
  manageUsers: boolean;
  manageRoles: boolean;
};

export type RoleDefinition = {
  slug: string;
  name: string;
  description: string;
  isSystem: boolean;
  permissions: RolePermissions;
  userCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

const VALID_ACCESS = new Set<AccessLevel>(["none", "view", "manage"]);
const VALID_MEDIA = new Set<MediaAccess>(["none", "view", "upload", "manage"]);
const VALID_TRASH = new Set<TrashAccess>(["none", "view", "restore", "purge"]);
const VALID_COLLECTIONS = new Set<string>(COLLECTIONS.map((c) => c.key));
const VALID_SETTINGS = new Set<string>(ALL_SETTING_KEYS);
const VALID_SUBMISSIONS = new Set<string>(ALL_SUBMISSION_TYPES);

function allCollections(level: AccessLevel): Partial<Record<CollectionKey, AccessLevel>> {
  const out: Partial<Record<CollectionKey, AccessLevel>> = {};
  for (const c of COLLECTIONS) out[c.key] = level;
  return out;
}

function allSettings(level: AccessLevel): Partial<Record<string, AccessLevel>> {
  const out: Partial<Record<string, AccessLevel>> = {};
  for (const k of ALL_SETTING_KEYS) out[k] = level;
  return out;
}

function allSubmissions(level: AccessLevel): Partial<Record<SubmissionType, AccessLevel>> {
  const out: Partial<Record<SubmissionType, AccessLevel>> = {};
  for (const t of ALL_SUBMISSION_TYPES) out[t] = level;
  return out;
}

export function createEmptyPermissions(): RolePermissions {
  return {
    isSuperAdmin: false,
    collections: allCollections("none"),
    settings: allSettings("none"),
    submissions: allSubmissions("none"),
    media: "none",
    trash: "none",
    audit: false,
    manageUsers: false,
    manageRoles: false,
  };
}

export function createSuperAdminPermissions(): RolePermissions {
  return {
    isSuperAdmin: true,
    collections: allCollections("manage"),
    settings: allSettings("manage"),
    submissions: allSubmissions("manage"),
    media: "manage",
    trash: "purge",
    audit: true,
    manageUsers: true,
    manageRoles: true,
  };
}

export function normalizePermissions(raw: unknown, forceSuperAdmin = false): RolePermissions {
  if (forceSuperAdmin) return createSuperAdminPermissions();
  const base = createEmptyPermissions();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;

  if (obj.isSuperAdmin === true) {
    return createSuperAdminPermissions();
  }

  if (obj.collections && typeof obj.collections === "object") {
    for (const [k, v] of Object.entries(obj.collections as Record<string, unknown>)) {
      if (VALID_COLLECTIONS.has(k) && VALID_ACCESS.has(v as AccessLevel)) {
        base.collections[k as CollectionKey] = v as AccessLevel;
      }
    }
  }

  if (obj.settings && typeof obj.settings === "object") {
    for (const [k, v] of Object.entries(obj.settings as Record<string, unknown>)) {
      if (VALID_SETTINGS.has(k) && VALID_ACCESS.has(v as AccessLevel)) {
        base.settings[k] = v as AccessLevel;
      }
    }
  }

  if (obj.submissions && typeof obj.submissions === "object") {
    for (const [k, v] of Object.entries(obj.submissions as Record<string, unknown>)) {
      if (VALID_SUBMISSIONS.has(k) && VALID_ACCESS.has(v as AccessLevel)) {
        base.submissions[k as SubmissionType] = v as AccessLevel;
      }
    }
  }

  if (VALID_MEDIA.has(obj.media as MediaAccess)) {
    base.media = obj.media as MediaAccess;
  }
  if (VALID_TRASH.has(obj.trash as TrashAccess)) {
    base.trash = obj.trash as TrashAccess;
  }
  base.audit = Boolean(obj.audit);
  base.manageUsers = Boolean(obj.manageUsers);
  base.manageRoles = Boolean(obj.manageRoles);

  return base;
}

export const SYSTEM_ROLE_SEEDS: Omit<RoleDefinition, "userCount" | "createdAt" | "updatedAt">[] = [
  {
    slug: "admin",
    name: "مدیر ارشد سامانه",
    description: "دسترسی کامل به تمام بخش‌ها، تنظیمات، مدیریت کاربران، تعریف نقش‌ها و حذف دائم",
    isSystem: true,
    permissions: createSuperAdminPermissions(),
  },
  {
    slug: "editor",
    name: "سردبیر محتوا",
    description: "مدیریت کامل ۲۳ کلکسیون محتوایی، ۹ بخش تنظیمات سایت، فرم‌های مخاطبان، آپلود رسانه و بازیابی سطل زباله",
    isSystem: true,
    permissions: {
      isSuperAdmin: false,
      collections: allCollections("manage"),
      settings: allSettings("manage"),
      submissions: allSubmissions("manage"),
      media: "upload",
      trash: "restore",
      audit: true,
      manageUsers: false,
      manageRoles: false,
    },
  },
  {
    slug: "hr",
    name: "منابع انسانی",
    description: "مدیریت فرصت‌های شغلی، مزایای همکاری، اخبار، اطلاعیه‌ها و صندوق رزومه‌های دریافتی",
    isSystem: true,
    permissions: {
      isSuperAdmin: false,
      collections: {
        ...allCollections("none"),
        jobs: "manage",
        job_benefits: "manage",
        events: "manage",
        announcements: "manage",
      },
      settings: {
        ...allSettings("none"),
        jobs_intro: "manage",
      },
      submissions: {
        ...allSubmissions("none"),
        resume: "manage",
      },
      media: "upload",
      trash: "restore",
      audit: false,
      manageUsers: false,
      manageRoles: false,
    },
  },
  {
    slug: "procurement",
    name: "تدارکات و پیمان‌ها",
    description: "مدیریت آگهی‌های مناقصه و مزایده، اخبار، اطلاعیه‌ها و پیگیری فیش‌ها و دعوت از شرکت‌ها",
    isSystem: true,
    permissions: {
      isSuperAdmin: false,
      collections: {
        ...allCollections("none"),
        auctions: "manage",
        events: "manage",
        announcements: "manage",
      },
      settings: allSettings("none"),
      submissions: {
        ...allSubmissions("none"),
        auction_bid: "manage",
        invite_company: "manage",
      },
      media: "upload",
      trash: "restore",
      audit: false,
      manageUsers: false,
      manageRoles: false,
    },
  },
  {
    slug: "viewer",
    name: "ناظر (فقط مشاهده)",
    description: "مشاهده خواندنی تمام بخش‌های محتوایی، تنظیمات، فرم‌ها و گزارش ممیزی بدون امکان تغییر",
    isSystem: true,
    permissions: {
      isSuperAdmin: false,
      collections: allCollections("view"),
      settings: allSettings("view"),
      submissions: allSubmissions("view"),
      media: "view",
      trash: "view",
      audit: true,
      manageUsers: false,
      manageRoles: false,
    },
  },
];

// --- Pure Permission Evaluators (used identically on server APIs & client UI) ---

export function isSuperAdmin(p: RolePermissions | null | undefined): boolean {
  return Boolean(p?.isSuperAdmin);
}

export function getCollectionAccess(
  p: RolePermissions | null | undefined,
  collection: CollectionKey,
): AccessLevel {
  if (!p) return "none";
  if (p.isSuperAdmin) return "manage";
  return p.collections?.[collection] ?? "none";
}

export function canViewCollection(
  p: RolePermissions | null | undefined,
  collection: CollectionKey,
): boolean {
  const lvl = getCollectionAccess(p, collection);
  return lvl === "view" || lvl === "manage";
}

export function canManageCollection(
  p: RolePermissions | null | undefined,
  collection: CollectionKey,
): boolean {
  return getCollectionAccess(p, collection) === "manage";
}

export function getSettingAccess(
  p: RolePermissions | null | undefined,
  key: string,
): AccessLevel {
  if (!p) return "none";
  if (p.isSuperAdmin) return "manage";
  return p.settings?.[key] ?? "none";
}

export function canViewSetting(p: RolePermissions | null | undefined, key: string): boolean {
  const lvl = getSettingAccess(p, key);
  return lvl === "view" || lvl === "manage";
}

export function canManageSetting(p: RolePermissions | null | undefined, key: string): boolean {
  return getSettingAccess(p, key) === "manage";
}

export function getSubmissionAccess(
  p: RolePermissions | null | undefined,
  formType: string,
): AccessLevel {
  if (!p) return "none";
  if (p.isSuperAdmin) return "manage";
  return p.submissions?.[formType as SubmissionType] ?? "none";
}

export function canViewSubmissionType(
  p: RolePermissions | null | undefined,
  formType: string,
): boolean {
  const lvl = getSubmissionAccess(p, formType);
  return lvl === "view" || lvl === "manage";
}

export function canManageSubmissionType(
  p: RolePermissions | null | undefined,
  formType: string,
): boolean {
  return getSubmissionAccess(p, formType) === "manage";
}

export function allowedSubmissionTypesFor(
  p: RolePermissions | null | undefined,
): SubmissionType[] {
  if (!p) return [];
  if (p.isSuperAdmin) return [...ALL_SUBMISSION_TYPES];
  return ALL_SUBMISSION_TYPES.filter((t) => canViewSubmissionType(p, t));
}

export function allowedCollectionsFor(
  p: RolePermissions | null | undefined,
): CollectionKey[] {
  if (!p) return [];
  if (p.isSuperAdmin) return COLLECTIONS.map((c) => c.key);
  return COLLECTIONS.filter((c) => canViewCollection(p, c.key)).map((c) => c.key);
}

export function canViewMedia(p: RolePermissions | null | undefined): boolean {
  if (!p) return false;
  if (p.isSuperAdmin) return true;
  return p.media === "view" || p.media === "upload" || p.media === "manage";
}

export function canUploadMedia(p: RolePermissions | null | undefined): boolean {
  if (!p) return false;
  if (p.isSuperAdmin) return true;
  return p.media === "upload" || p.media === "manage";
}

export function canDeleteMedia(p: RolePermissions | null | undefined): boolean {
  if (!p) return false;
  if (p.isSuperAdmin) return true;
  return p.media === "manage";
}

export function canViewTrash(p: RolePermissions | null | undefined): boolean {
  if (!p) return false;
  if (p.isSuperAdmin) return true;
  return p.trash === "view" || p.trash === "restore" || p.trash === "purge";
}

export function canRestoreTrash(p: RolePermissions | null | undefined): boolean {
  if (!p) return false;
  if (p.isSuperAdmin) return true;
  return p.trash === "restore" || p.trash === "purge";
}

export function canPurgeTrash(p: RolePermissions | null | undefined): boolean {
  if (!p) return false;
  if (p.isSuperAdmin) return true;
  return p.trash === "purge";
}

export function canViewAudit(p: RolePermissions | null | undefined): boolean {
  return Boolean(p?.isSuperAdmin || p?.audit);
}

export function canManageUsersPerm(p: RolePermissions | null | undefined): boolean {
  return Boolean(p?.isSuperAdmin || p?.manageUsers);
}

export function canManageRolesPerm(p: RolePermissions | null | undefined): boolean {
  return Boolean(p?.isSuperAdmin || p?.manageRoles);
}

/** Summarizes a RolePermissions object into readable counts for role cards. */
export function summarizePermissions(p: RolePermissions): {
  manageCount: number;
  viewCount: number;
  totalCapabilities: number;
} {
  if (p.isSuperAdmin) {
    return {
      manageCount: COLLECTIONS.length + ALL_SETTING_KEYS.length + ALL_SUBMISSION_TYPES.length + 5,
      viewCount: 0,
      totalCapabilities: COLLECTIONS.length + ALL_SETTING_KEYS.length + ALL_SUBMISSION_TYPES.length + 5,
    };
  }
  let manageCount = 0;
  let viewCount = 0;
  for (const c of COLLECTIONS) {
    const lvl = p.collections?.[c.key] ?? "none";
    if (lvl === "manage") manageCount++;
    else if (lvl === "view") viewCount++;
  }
  for (const k of ALL_SETTING_KEYS) {
    const lvl = p.settings?.[k] ?? "none";
    if (lvl === "manage") manageCount++;
    else if (lvl === "view") viewCount++;
  }
  for (const t of ALL_SUBMISSION_TYPES) {
    const lvl = p.submissions?.[t] ?? "none";
    if (lvl === "manage") manageCount++;
    else if (lvl === "view") viewCount++;
  }
  if (p.media === "manage" || p.media === "upload") manageCount++;
  else if (p.media === "view") viewCount++;
  if (p.trash === "purge" || p.trash === "restore") manageCount++;
  else if (p.trash === "view") viewCount++;
  if (p.audit) viewCount++;
  if (p.manageUsers) manageCount++;
  if (p.manageRoles) manageCount++;

  return { manageCount, viewCount, totalCapabilities: manageCount + viewCount };
}

const ACCESS_RANK: Record<AccessLevel, number> = { none: 0, view: 1, manage: 2 };
const MEDIA_RANK: Record<MediaAccess, number> = { none: 0, view: 1, upload: 2, manage: 3 };
const TRASH_RANK: Record<TrashAccess, number> = { none: 0, view: 1, restore: 2, purge: 3 };

/** Prevents privilege escalation: returns true if target grants rights exceeding actor's own. */
export function exceedsActorPermissions(
  actor: RolePermissions | null | undefined,
  target: RolePermissions | null | undefined,
): boolean {
  if (!target) return false;
  if (!actor) return true;
  if (actor.isSuperAdmin) return false;
  if (target.isSuperAdmin) return true;
  if (target.manageRoles && !actor.manageRoles) return true;
  if (target.manageUsers && !actor.manageUsers) return true;
  if (target.audit && !actor.audit) return true;
  if (MEDIA_RANK[target.media] > MEDIA_RANK[actor.media]) return true;
  if (TRASH_RANK[target.trash] > TRASH_RANK[actor.trash]) return true;
  for (const c of COLLECTIONS) {
    if (ACCESS_RANK[getCollectionAccess(target, c.key)] > ACCESS_RANK[getCollectionAccess(actor, c.key)]) {
      return true;
    }
  }
  for (const k of ALL_SETTING_KEYS) {
    if (ACCESS_RANK[getSettingAccess(target, k)] > ACCESS_RANK[getSettingAccess(actor, k)]) {
      return true;
    }
  }
  for (const t of ALL_SUBMISSION_TYPES) {
    if (ACCESS_RANK[getSubmissionAccess(target, t)] > ACCESS_RANK[getSubmissionAccess(actor, t)]) {
      return true;
    }
  }
  return false;
}
