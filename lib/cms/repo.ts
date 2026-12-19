import crypto from "node:crypto";
import { getDb } from "./db";
import type { CollectionKey } from "./collections";

export type ContentRecord = {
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
  lang: string;
  createdAt: string;
  updatedAt: string;
};

type RawContentRow = {
  id: string;
  collection: string;
  slug: string | null;
  title: string;
  subtitle: string | null;
  summary: string | null;
  body_json: string;
  image: string | null;
  status: string;
  priority: number;
  is_featured: number;
  views_count: number;
  lang: string;
  created_at: string;
  updated_at: string;
};

function safeJson(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function mapRow(row: RawContentRow): ContentRecord {
  return {
    id: row.id,
    collection: row.collection as CollectionKey,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    summary: row.summary,
    body: safeJson(row.body_json),
    image: row.image,
    status: row.status,
    priority: row.priority,
    isFeatured: Boolean(row.is_featured),
    viewsCount: row.views_count,
    lang: row.lang,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listItems(
  collection: CollectionKey,
  options?: { activeOnly?: boolean; q?: string; limit?: number; orderByDate?: boolean },
): ContentRecord[] {
  const db = getDb();
  const activeOnly = options?.activeOnly ?? false;
  const limit = Math.min(Math.max(options?.limit ?? 200, 1), 500);
  const q = (options?.q ?? "").trim();

  const clauses: string[] = ["collection = ?"];
  const params: (string | number)[] = [collection];

  if (activeOnly) {
    if (collection === "auctions") {
      clauses.push("status IN ('INPROGRESS', 'RENEWED', 'CANCELLED')");
    } else {
      clauses.push("status = 'ACTIVE'");
    }
  }

  if (q) {
    clauses.push("(title LIKE ? OR COALESCE(summary, '') LIKE ? OR COALESCE(slug, '') LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like);
  }

  const orderSql = options?.orderByDate
    ? "created_at DESC, priority ASC"
    : "priority ASC, created_at DESC";

  const rows = db
    .prepare(
      `SELECT * FROM content_items
       WHERE ${clauses.join(" AND ")}
       ORDER BY ${orderSql}
       LIMIT ?`,
    )
    .all(...params, limit) as RawContentRow[];

  return rows.map(mapRow);
}

export function getItem(collection: CollectionKey, id: string): ContentRecord | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM content_items WHERE collection = ? AND id = ? LIMIT 1")
    .get(collection, id) as RawContentRow | undefined;
  return row ? mapRow(row) : null;
}

export function createItem(
  collection: CollectionKey,
  input: {
    id?: string;
    slug?: string | null;
    title: string;
    subtitle?: string | null;
    summary?: string | null;
    body?: Record<string, unknown>;
    image?: string | null;
    status?: string;
    priority?: number;
    isFeatured?: boolean;
    createdAt?: string;
  },
): ContentRecord {
  const db = getDb();
  const id = input.id?.trim() || crypto.randomBytes(12).toString("hex");
  const ts = new Date().toISOString();
  const createdAt = input.createdAt?.trim() || ts;

  db.prepare(
    `INSERT INTO content_items
     (id, collection, slug, title, subtitle, summary, body_json, image, status, priority, is_featured, views_count, lang, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'fa', ?, ?)`,
  ).run(
    id,
    collection,
    input.slug?.trim() || null,
    input.title.trim(),
    input.subtitle?.trim() || null,
    input.summary?.trim() || null,
    JSON.stringify(input.body ?? {}),
    input.image?.trim() || null,
    input.status || (collection === "auctions" ? "INPROGRESS" : "ACTIVE"),
    Number.isFinite(input.priority) ? Number(input.priority) : 0,
    input.isFeatured ? 1 : 0,
    createdAt,
    ts,
  );

  return getItem(collection, id)!;
}

export function updateItem(
  collection: CollectionKey,
  id: string,
  input: Partial<{
    slug: string | null;
    title: string;
    subtitle: string | null;
    summary: string | null;
    body: Record<string, unknown>;
    image: string | null;
    status: string;
    priority: number;
    isFeatured: boolean;
    createdAt: string;
  }>,
): ContentRecord | null {
  const existing = getItem(collection, id);
  if (!existing) return null;

  const db = getDb();
  const ts = new Date().toISOString();
  const mergedBody = input.body ? { ...existing.body, ...input.body } : existing.body;

  db.prepare(
    `UPDATE content_items
     SET slug = ?, title = ?, subtitle = ?, summary = ?, body_json = ?,
         image = ?, status = ?, priority = ?, is_featured = ?, created_at = ?, updated_at = ?
     WHERE collection = ? AND id = ?`,
  ).run(
    input.slug !== undefined ? (input.slug?.trim() || null) : existing.slug,
    input.title !== undefined ? input.title.trim() : existing.title,
    input.subtitle !== undefined ? (input.subtitle?.trim() || null) : existing.subtitle,
    input.summary !== undefined ? (input.summary?.trim() || null) : existing.summary,
    JSON.stringify(mergedBody),
    input.image !== undefined ? (input.image?.trim() || null) : existing.image,
    input.status !== undefined ? input.status : existing.status,
    input.priority !== undefined ? Number(input.priority) : existing.priority,
    input.isFeatured !== undefined ? (input.isFeatured ? 1 : 0) : existing.isFeatured ? 1 : 0,
    input.createdAt !== undefined && input.createdAt.trim() ? input.createdAt.trim() : existing.createdAt,
    ts,
    collection,
    id,
  );

  return getItem(collection, id);
}

export function deleteItem(collection: CollectionKey, id: string): boolean {
  const db = getDb();
  const res = db
    .prepare("DELETE FROM content_items WHERE collection = ? AND id = ?")
    .run(collection, id);
  return res.changes > 0;
}

export function getSetting<T = unknown>(key: string): T | null {
  const db = getDb();
  const row = db
    .prepare("SELECT value_json FROM site_settings WHERE key = ? LIMIT 1")
    .get(key) as { value_json: string } | undefined;
  if (!row) return null;
  try {
    return JSON.parse(row.value_json) as T;
  } catch {
    return null;
  }
}

export function listSettings(): { key: string; label: string; value: unknown; updatedAt: string }[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT key, label, value_json, updated_at FROM site_settings ORDER BY key ASC LIMIT 100")
    .all() as { key: string; label: string; value_json: string; updated_at: string }[];
  return rows.map((r) => ({
    key: r.key,
    label: r.label,
    value: safeJson(r.value_json),
    updatedAt: r.updated_at,
  }));
}

export function upsertSetting(key: string, label: string, value: unknown) {
  const db = getDb();
  const ts = new Date().toISOString();
  db.prepare(
    `INSERT INTO site_settings (key, label, value_json, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
  ).run(key, label, JSON.stringify(value), ts);
  return getSetting(key);
}

export type SubmissionRecord = {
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

export function createSubmission(input: {
  formType: "contact" | "survey" | "resume" | "invite_company" | "auction_bid";
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
  payload: Record<string, unknown>;
  attachmentPath?: string | null;
}): SubmissionRecord {
  const db = getDb();
  const id = crypto.randomBytes(12).toString("hex");
  const prefix = input.formType.slice(0, 3).toUpperCase();
  const trackingCode = `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const ts = new Date().toISOString();

  db.prepare(
    `INSERT INTO form_submissions
     (id, form_type, full_name, email, phone, payload_json, attachment_path, status, tracking_code, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'NEW', ?, ?)`,
  ).run(
    id,
    input.formType,
    input.fullName?.trim() || null,
    input.email?.trim() || null,
    input.phone?.trim() || null,
    JSON.stringify(input.payload),
    input.attachmentPath || null,
    trackingCode,
    ts,
  );

  return {
    id,
    formType: input.formType,
    fullName: input.fullName?.trim() || null,
    email: input.email?.trim() || null,
    phone: input.phone?.trim() || null,
    payload: input.payload,
    attachmentPath: input.attachmentPath || null,
    status: "NEW",
    trackingCode,
    createdAt: ts,
  };
}

export function listSubmissions(options?: { formType?: string; status?: string; limit?: number }): SubmissionRecord[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: (string | number)[] = [];
  if (options?.formType) {
    clauses.push("form_type = ?");
    params.push(options.formType);
  }
  if (options?.status) {
    clauses.push("status = ?");
    params.push(options.status);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const limit = Math.min(Math.max(options?.limit ?? 150, 1), 500);

  const rows = db
    .prepare(
      `SELECT * FROM form_submissions ${where} ORDER BY created_at DESC LIMIT ?`,
    )
    .all(...params, limit) as {
    id: string;
    form_type: string;
    full_name: string | null;
    email: string | null;
    phone: string | null;
    payload_json: string;
    attachment_path: string | null;
    status: string;
    tracking_code: string;
    created_at: string;
  }[];

  return rows.map((r) => ({
    id: r.id,
    formType: r.form_type,
    fullName: r.full_name,
    email: r.email,
    phone: r.phone,
    payload: safeJson(r.payload_json),
    attachmentPath: r.attachment_path,
    status: r.status,
    trackingCode: r.tracking_code,
    createdAt: r.created_at,
  }));
}

export function updateSubmissionStatus(id: string, status: string): boolean {
  const allowed = new Set(["NEW", "REVIEWED", "ARCHIVED"]);
  if (!allowed.has(status)) return false;
  const db = getDb();
  const res = db.prepare("UPDATE form_submissions SET status = ? WHERE id = ?").run(status, id);
  return res.changes > 0;
}

export function deleteSubmission(id: string): boolean {
  const db = getDb();
  const res = db.prepare("DELETE FROM form_submissions WHERE id = ?").run(id);
  return res.changes > 0;
}

export function getOverviewCounts() {
  const db = getDb();
  const colRows = db
    .prepare("SELECT collection, COUNT(*) AS cnt FROM content_items GROUP BY collection")
    .all() as { collection: string; cnt: number }[];
  const subRows = db
    .prepare("SELECT form_type, status, COUNT(*) AS cnt FROM form_submissions GROUP BY form_type, status")
    .all() as { form_type: string; status: string; cnt: number }[];
  const uploadRow = db.prepare("SELECT COUNT(*) AS cnt FROM uploads").get() as { cnt: number };

  const collections: Record<string, number> = {};
  for (const r of colRows) collections[r.collection] = r.cnt;

  let submissionsTotal = 0;
  let submissionsNew = 0;
  const submissionsByType: Record<string, number> = {};
  for (const r of subRows) {
    submissionsTotal += r.cnt;
    if (r.status === "NEW") submissionsNew += r.cnt;
    submissionsByType[r.form_type] = (submissionsByType[r.form_type] ?? 0) + r.cnt;
  }

  return {
    collections,
    submissionsTotal,
    submissionsNew,
    submissionsByType,
    uploadsTotal: uploadRow.cnt,
  };
}
