import crypto from "node:crypto";
import { getDb } from "./db";
import type { CollectionKey } from "./collections";
import type { AdminUser } from "./auth";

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
  deletedAt: string | null;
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
  deleted_at?: string | null;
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
    deletedAt: row.deleted_at ?? null,
  };
}

export function listItems(
  collection: CollectionKey,
  options?: {
    activeOnly?: boolean;
    includeDeleted?: boolean;
    q?: string;
    limit?: number;
    orderByDate?: boolean;
  },
): ContentRecord[] {
  const db = getDb();
  const activeOnly = options?.activeOnly ?? false;
  const includeDeleted = options?.includeDeleted ?? false;
  const limit = Math.min(Math.max(options?.limit ?? 200, 1), 500);
  const q = (options?.q ?? "").trim();

  const clauses: string[] = ["collection = ?"];
  const params: (string | number)[] = [collection];

  if (!includeDeleted) {
    clauses.push("deleted_at IS NULL");
  }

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

export function isPublicStatus(collection: CollectionKey, status: string): boolean {
  if (collection === "auctions") {
    return status === "INPROGRESS" || status === "RENEWED" || status === "CANCELLED";
  }
  return status === "ACTIVE";
}

export function getItem(
  collection: CollectionKey,
  id: string,
  options?: { includeDeleted?: boolean; activeOnly?: boolean },
): ContentRecord | null {
  const db = getDb();
  const sql = options?.includeDeleted
    ? "SELECT * FROM content_items WHERE collection = ? AND id = ? LIMIT 1"
    : "SELECT * FROM content_items WHERE collection = ? AND id = ? AND deleted_at IS NULL LIMIT 1";
  const row = db.prepare(sql).get(collection, id) as RawContentRow | undefined;
  if (!row) return null;
  const item = mapRow(row);
  if (options?.activeOnly && !isPublicStatus(collection, item.status)) {
    return null;
  }
  return item;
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
     (id, collection, slug, title, subtitle, summary, body_json, image, status, priority, is_featured, views_count, lang, created_at, updated_at, deleted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'fa', ?, ?, NULL)`,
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
     WHERE collection = ? AND id = ? AND deleted_at IS NULL`,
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

/** Soft-delete moves record to recycle bin so it can be restored later. */
export function deleteItem(collection: CollectionKey, id: string): boolean {
  const db = getDb();
  const ts = new Date().toISOString();
  const res = db
    .prepare(
      "UPDATE content_items SET deleted_at = ?, updated_at = ? WHERE collection = ? AND id = ? AND deleted_at IS NULL",
    )
    .run(ts, ts, collection, id);
  return res.changes > 0;
}

export function restoreItem(collection: CollectionKey, id: string): boolean {
  const db = getDb();
  const ts = new Date().toISOString();
  const res = db
    .prepare(
      "UPDATE content_items SET deleted_at = NULL, updated_at = ? WHERE collection = ? AND id = ? AND deleted_at IS NOT NULL",
    )
    .run(ts, collection, id);
  return res.changes > 0;
}

export function purgeItem(collection: CollectionKey, id: string): boolean {
  const db = getDb();
  const res = db
    .prepare("DELETE FROM content_items WHERE collection = ? AND id = ?")
    .run(collection, id);
  return res.changes > 0;
}

export function listTrash(limit = 200, allowedCollections?: CollectionKey[]): ContentRecord[] {
  if (allowedCollections && allowedCollections.length === 0) return [];
  const db = getDb();
  const safeLimit = Math.min(Math.max(limit, 1), 500);
  if (allowedCollections && allowedCollections.length > 0) {
    const placeholders = allowedCollections.map(() => "?").join(", ");
    const rows = db
      .prepare(
        `SELECT * FROM content_items
         WHERE deleted_at IS NOT NULL AND collection IN (${placeholders})
         ORDER BY deleted_at DESC LIMIT ?`,
      )
      .all(...allowedCollections, safeLimit) as RawContentRow[];
    return rows.map(mapRow);
  }
  const rows = db
    .prepare(
      "SELECT * FROM content_items WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC LIMIT ?",
    )
    .all(safeLimit) as RawContentRow[];
  return rows.map(mapRow);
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

type RawSubmissionRow = {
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
};

function mapSubmissionRow(r: RawSubmissionRow): SubmissionRecord {
  return {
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
  };
}

export function getSubmissionById(id: string): SubmissionRecord | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM form_submissions WHERE id = ? LIMIT 1")
    .get(id) as RawSubmissionRow | undefined;
  return row ? mapSubmissionRow(row) : null;
}

export function findSubmissionByAttachment(filename: string): SubmissionRecord | null {
  const db = getDb();
  const url = `/api/admin/submissions/file/${filename}`;
  const row = db
    .prepare(
      `SELECT * FROM form_submissions
       WHERE attachment_path = ? OR payload_json LIKE ?
       LIMIT 1`,
    )
    .get(url, `%${url}%`) as RawSubmissionRow | undefined;
  return row ? mapSubmissionRow(row) : null;
}

export function listSubmissions(options?: {
  formType?: string;
  allowedTypes?: string[];
  status?: string;
  limit?: number;
}): SubmissionRecord[] {
  if (options?.allowedTypes && options.allowedTypes.length === 0) {
    return [];
  }
  const db = getDb();
  const clauses: string[] = [];
  const params: (string | number)[] = [];
  if (options?.formType) {
    clauses.push("form_type = ?");
    params.push(options.formType);
  }
  if (options?.allowedTypes && options.allowedTypes.length > 0) {
    clauses.push(`form_type IN (${options.allowedTypes.map(() => "?").join(", ")})`);
    params.push(...options.allowedTypes);
  }
  if (options?.status) {
    clauses.push("status = ?");
    params.push(options.status);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const limit = Math.min(Math.max(options?.limit ?? 150, 1), 500);

  const rows = db
    .prepare(`SELECT * FROM form_submissions ${where} ORDER BY created_at DESC LIMIT ?`)
    .all(...params, limit) as RawSubmissionRow[];

  return rows.map(mapSubmissionRow);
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

export type AuditLogRecord = {
  id: string;
  userId: string | null;
  username: string | null;
  displayName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: string;
};

export function logAudit(input: {
  user: AdminUser | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
}) {
  try {
    const db = getDb();
    const id = crypto.randomBytes(10).toString("hex");
    const ts = new Date().toISOString();
    db.prepare(
      `INSERT INTO audit_logs
       (id, user_id, username, display_name, action, entity_type, entity_id, summary, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      input.user?.id ?? null,
      input.user?.username ?? null,
      input.user?.displayName ?? null,
      input.action,
      input.entityType,
      input.entityId ?? null,
      input.summary.slice(0, 240),
      ts,
    );
  } catch {
    // Non-fatal: never block primary CMS mutation on audit write error
  }
}

export function listAuditLogs(options?: { action?: string; limit?: number }): AuditLogRecord[] {
  const db = getDb();
  const limit = Math.min(Math.max(options?.limit ?? 150, 1), 500);
  const rows = options?.action
    ? (db
        .prepare("SELECT * FROM audit_logs WHERE action = ? ORDER BY created_at DESC LIMIT ?")
        .all(options.action, limit) as {
        id: string;
        user_id: string | null;
        username: string | null;
        display_name: string | null;
        action: string;
        entity_type: string;
        entity_id: string | null;
        summary: string;
        created_at: string;
      }[])
    : (db
        .prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?")
        .all(limit) as {
        id: string;
        user_id: string | null;
        username: string | null;
        display_name: string | null;
        action: string;
        entity_type: string;
        entity_id: string | null;
        summary: string;
        created_at: string;
      }[]);

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    username: r.username,
    displayName: r.display_name,
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id,
    summary: r.summary,
    createdAt: r.created_at,
  }));
}

export function getOverviewCounts(options?: {
  allowedCollections?: CollectionKey[];
  allowedSubmissionTypes?: string[];
  canViewMedia?: boolean;
  canViewTrash?: boolean;
  canViewAudit?: boolean;
  canManageUsers?: boolean;
  canManageRoles?: boolean;
}) {
  const db = getDb();
  const colRows = db
    .prepare(
      "SELECT collection, COUNT(*) AS cnt FROM content_items WHERE deleted_at IS NULL GROUP BY collection",
    )
    .all() as { collection: string; cnt: number }[];

  const allowedColsSet = options?.allowedCollections ? new Set<string>(options.allowedCollections) : null;
  const collections: Record<string, number> = {};
  for (const r of colRows) {
    if (allowedColsSet && !allowedColsSet.has(r.collection)) continue;
    collections[r.collection] = r.cnt;
  }

  let trashTotal = 0;
  if (options?.canViewTrash ?? true) {
    if (allowedColsSet) {
      if (allowedColsSet.size > 0) {
        const trashRows = db
          .prepare(
            "SELECT collection, COUNT(*) AS cnt FROM content_items WHERE deleted_at IS NOT NULL GROUP BY collection",
          )
          .all() as { collection: string; cnt: number }[];
        for (const r of trashRows) {
          if (allowedColsSet.has(r.collection)) trashTotal += r.cnt;
        }
      }
    } else {
      const trashRow = db
        .prepare("SELECT COUNT(*) AS cnt FROM content_items WHERE deleted_at IS NOT NULL")
        .get() as { cnt: number };
      trashTotal = trashRow.cnt;
    }
  }

  const subRows = db
    .prepare("SELECT form_type, status, COUNT(*) AS cnt FROM form_submissions GROUP BY form_type, status")
    .all() as { form_type: string; status: string; cnt: number }[];

  const allowedSubSet = options?.allowedSubmissionTypes ? new Set(options.allowedSubmissionTypes) : null;
  let submissionsTotal = 0;
  let submissionsNew = 0;
  const submissionsByType: Record<string, number> = {};
  for (const r of subRows) {
    if (allowedSubSet && !allowedSubSet.has(r.form_type)) continue;
    submissionsTotal += r.cnt;
    if (r.status === "NEW") submissionsNew += r.cnt;
    submissionsByType[r.form_type] = (submissionsByType[r.form_type] ?? 0) + r.cnt;
  }

  const uploadsTotal =
    (options?.canViewMedia ?? true)
      ? ((db.prepare("SELECT COUNT(*) AS cnt FROM uploads").get() as { cnt: number }).cnt)
      : 0;
  const auditTotal =
    (options?.canViewAudit ?? true)
      ? ((db.prepare("SELECT COUNT(*) AS cnt FROM audit_logs").get() as { cnt: number }).cnt)
      : 0;
  const usersTotal =
    (options?.canManageUsers ?? true)
      ? ((db.prepare("SELECT COUNT(*) AS cnt FROM admin_users WHERE is_active = 1").get() as { cnt: number }).cnt)
      : 0;
  const rolesTotal =
    (options?.canManageRoles ?? true)
      ? ((db.prepare("SELECT COUNT(*) AS cnt FROM admin_roles").get() as { cnt: number }).cnt)
      : 0;

  return {
    collections,
    trashTotal,
    submissionsTotal,
    submissionsNew,
    submissionsByType,
    uploadsTotal,
    auditTotal,
    usersTotal,
    rolesTotal,
  };
}
