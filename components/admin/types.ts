import type { CollectionKey, FieldDef } from "@/lib/cms/collections";

export type AdminUser = {
  id: string;
  username: string;
  displayName: string;
  role: string;
};

export type ContentItem = {
  id: string;
  collection: CollectionKey;
  slug: string | null;
  title: string;
  subtitle: string | null;
  summary: string | null;
  body: Record<string, unknown>;
  image: string | null;
  status: string;
  priority: number;
  isFeatured: boolean;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
};

export type SubmissionItem = {
  id: string;
  formType: string;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  payload: Record<string, unknown>;
  attachmentPath: string | null;
  status: string;
  trackingCode: string;
  createdAt: string;
};

export type OverviewData = {
  collections: Record<string, number>;
  trashTotal?: number;
  auditTotal?: number;
  usersTotal?: number;
  submissionsTotal: number;
  submissionsNew: number;
  submissionsByType: Record<string, number>;
  uploadsTotal: number;
  recentSubmissions: SubmissionItem[];
};

export type UploadItem = {
  id: string;
  filename: string;
  url: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

export type ActiveView =
  | { kind: "overview" }
  | { kind: "collection"; key: CollectionKey }
  | { kind: "settings"; key: string }
  | { kind: "submissions" }
  | { kind: "uploads" }
  | { kind: "trash" }
  | { kind: "audit" }
  | { kind: "users" }
  | { kind: "security" };

export const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "فعال",
  DEACTIVE: "غیرفعال",
  INPROGRESS: "در حال انجام",
  RENEWED: "تجدید شده",
  CANCELLED: "باطل شده",
  NEW: "جدید",
  REVIEWED: "بررسی‌شده",
  ARCHIVED: "بایگانی",
};

export const GROUP_LABELS: Record<string, string> = {
  content: "محتوای اصلی",
  home: "صفحه اصلی",
  pages: "صفحات سازمانی",
};

export const PAYLOAD_KEY_LABELS: Record<string, string> = {
  firstName: "نام",
  lastName: "نام خانوادگی",
  fullName: "نام کامل",
  companyName: "نام شرکت",
  phoneNumber: "شماره تماس",
  email: "ایمیل",
  description: "توضیحات",
  context: "زمینه همکاری",
  jobId: "شناسه شغل",
  auctionId: "شناسه آگهی",
  auctionNumber: "شماره آگهی",
  auctionSubject: "موضوع آگهی",
  nationalCode: "کد ملی",
  nationalID: "کد / شناسه ملی",
  nationalId: "شناسه ملی",
  economicCode: "کد اقتصادی",
  address: "نشانی",
};

export const ATTACHMENT_FIELD_LABELS: Record<string, string> = {
  file: "فایل پیوست",
  resume: "فایل رزومه",
  cv: "فایل رزومه",
  newspaper: "روزنامه رسمی",
  catalog: "کاتالوگ و معرفی‌نامه",
  receipt: "فیش واریزی",
};

export function allowedSubmissionTypesForRole(role: string): string[] {
  if (role === "admin" || role === "editor" || role === "viewer") {
    return ["contact", "survey", "resume", "invite_company", "auction_bid"];
  }
  if (role === "hr") return ["resume"];
  if (role === "procurement") return ["auction_bid", "invite_company"];
  return [];
}

export function canEditSubmissionsForRole(role: string): boolean {
  return role !== "viewer";
}

export function faNum(n: number): string {
  return n.toLocaleString("fa-IR");
}

export function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function statusTone(status: string): "ok" | "warn" | "muted" | "info" {
  if (status === "ACTIVE" || status === "INPROGRESS" || status === "REVIEWED") return "ok";
  if (status === "RENEWED" || status === "NEW") return "info";
  if (status === "CANCELLED" || status === "DEACTIVE") return "warn";
  return "muted";
}

export function resolveImg(raw: string): string {
  return raw.startsWith("/") ? raw : `/images/${raw.split("?")[0].split("/").pop()}`;
}

export function isWideField(f: FieldDef): boolean {
  return (
    f.key === "title" ||
    f.key === "summary" ||
    f.key === "description" ||
    f.type === "textarea" ||
    f.type === "lines" ||
    f.type === "json" ||
    f.type === "image" ||
    f.type === "file"
  );
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "م";
  if (parts.length === 1) return parts[0].slice(0, 1);
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`;
}
