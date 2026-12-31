import crypto from "node:crypto";
import { getDb, withTransaction } from "./db";
import { SETTING_LABELS, type CollectionKey } from "./collections";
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

function clampLimit(val: number | undefined, fallback: number, max = 500): number {
  if (val === undefined || !Number.isFinite(val)) return fallback;
  return Math.min(Math.max(Math.trunc(val), 1), max);
}

function clampOffset(val: number | undefined): number {
  if (val === undefined || !Number.isFinite(val)) return 0;
  return Math.max(Math.trunc(val), 0);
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

type ItemsFilterOptions = {
  activeOnly?: boolean;
  includeDeleted?: boolean;
  status?: string;
  type?: string;
  q?: string;
};

function buildItemsWhere(collection: CollectionKey, options?: ItemsFilterOptions) {
  const activeOnly = options?.activeOnly ?? false;
  const includeDeleted = options?.includeDeleted ?? false;
  const q = (options?.q ?? "").trim();
  const status = (options?.status ?? "").trim();
  const type = (options?.type ?? "").trim();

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
  } else if (status) {
    clauses.push("status = ?");
    params.push(status);
  }

  if (collection === "auctions" && type) {
    clauses.push("json_extract(body_json, '$.type') = ?");
    params.push(type);
  }

  if (q) {
    clauses.push("(title LIKE ? OR COALESCE(summary, '') LIKE ? OR COALESCE(slug, '') LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like);
  }

  return { whereSql: clauses.join(" AND "), params };
}

export function listItems(
  collection: CollectionKey,
  options?: ItemsFilterOptions & {
    limit?: number;
    offset?: number;
    orderByDate?: boolean;
  },
): ContentRecord[] {
  const db = getDb();
  const limit = clampLimit(options?.limit, 200, 500);
  const offset = clampOffset(options?.offset);
  const { whereSql, params } = buildItemsWhere(collection, options);

  const orderSql = options?.orderByDate
    ? "created_at DESC, priority ASC"
    : "priority ASC, created_at DESC";

  const rows = db
    .prepare(
      `SELECT * FROM content_items
       WHERE ${whereSql}
       ORDER BY ${orderSql}
       LIMIT ? OFFSET ?`,
    )
    .all(...params, limit, offset) as RawContentRow[];

  return rows.map(mapRow);
}

export function countItems(collection: CollectionKey, options?: ItemsFilterOptions): number {
  const db = getDb();
  const { whereSql, params } = buildItemsWhere(collection, options);
  const row = db
    .prepare(`SELECT COUNT(*) AS cnt FROM content_items WHERE ${whereSql}`)
    .get(...params) as { cnt: number };
  return row.cnt;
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

export type UpdateItemResult =
  | { ok: true; data: ContentRecord }
  | { ok: false; reason: "not_found" | "conflict"; currentUpdatedAt?: string };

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
  expectedUpdatedAt?: string,
): UpdateItemResult {
  const db = getDb();
  return withTransaction(db, () => {
    const existing = getItem(collection, id);
    if (!existing) return { ok: false, reason: "not_found" } as const;

    if (expectedUpdatedAt && existing.updatedAt !== expectedUpdatedAt) {
      return {
        ok: false,
        reason: "conflict",
        currentUpdatedAt: existing.updatedAt,
      } as const;
    }

    const ts = new Date().toISOString();
    const mergedBody = input.body ? { ...existing.body, ...input.body } : existing.body;
    const nextCreatedAt =
      input.createdAt !== undefined && input.createdAt.trim() && input.createdAt.trim().toLowerCase() !== "null"
        ? input.createdAt.trim()
        : existing.createdAt;

    const sql = expectedUpdatedAt
      ? `UPDATE content_items
         SET slug = ?, title = ?, subtitle = ?, summary = ?, body_json = ?,
             image = ?, status = ?, priority = ?, is_featured = ?, created_at = ?, updated_at = ?
         WHERE collection = ? AND id = ? AND deleted_at IS NULL AND updated_at = ?`
      : `UPDATE content_items
         SET slug = ?, title = ?, subtitle = ?, summary = ?, body_json = ?,
             image = ?, status = ?, priority = ?, is_featured = ?, created_at = ?, updated_at = ?
         WHERE collection = ? AND id = ? AND deleted_at IS NULL`;

    const args = [
      input.slug !== undefined ? (input.slug?.trim() || null) : existing.slug,
      input.title !== undefined ? input.title.trim() : existing.title,
      input.subtitle !== undefined ? (input.subtitle?.trim() || null) : existing.subtitle,
      input.summary !== undefined ? (input.summary?.trim() || null) : existing.summary,
      JSON.stringify(mergedBody),
      input.image !== undefined ? (input.image?.trim() || null) : existing.image,
      input.status !== undefined ? input.status : existing.status,
      input.priority !== undefined ? Number(input.priority) : existing.priority,
      input.isFeatured !== undefined ? (input.isFeatured ? 1 : 0) : existing.isFeatured ? 1 : 0,
      nextCreatedAt,
      ts,
      collection,
      id,
      ...(expectedUpdatedAt ? [expectedUpdatedAt] : []),
    ];

    const res = db.prepare(sql).run(...args);
    if (res.changes === 0) {
      const current = getItem(collection, id);
      if (!current) return { ok: false, reason: "not_found" } as const;
      return {
        ok: false,
        reason: "conflict",
        currentUpdatedAt: current.updatedAt,
      } as const;
    }

    return { ok: true, data: getItem(collection, id)! } as const;
  });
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

/** Permanently deletes an item only if it is already in the recycle bin (F-09). */
export function purgeItem(collection: CollectionKey, id: string): boolean {
  const db = getDb();
  const res = db
    .prepare(
      "DELETE FROM content_items WHERE collection = ? AND id = ? AND deleted_at IS NOT NULL",
    )
    .run(collection, id);
  return res.changes > 0;
}

export function listTrash(
  limit = 200,
  allowedCollections?: CollectionKey[],
  offset = 0,
): ContentRecord[] {
  if (allowedCollections && allowedCollections.length === 0) return [];
  const db = getDb();
  const safeLimit = clampLimit(limit, 200, 500);
  const safeOffset = clampOffset(offset);
  if (allowedCollections && allowedCollections.length > 0) {
    const placeholders = allowedCollections.map(() => "?").join(", ");
    const rows = db
      .prepare(
        `SELECT * FROM content_items
         WHERE deleted_at IS NOT NULL AND collection IN (${placeholders})
         ORDER BY deleted_at DESC LIMIT ? OFFSET ?`,
      )
      .all(...allowedCollections, safeLimit, safeOffset) as RawContentRow[];
    return rows.map(mapRow);
  }
  const rows = db
    .prepare(
      "SELECT * FROM content_items WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC LIMIT ? OFFSET ?",
    )
    .all(safeLimit, safeOffset) as RawContentRow[];
  return rows.map(mapRow);
}

export function countTrash(allowedCollections?: CollectionKey[]): number {
  if (allowedCollections && allowedCollections.length === 0) return 0;
  const db = getDb();
  if (allowedCollections && allowedCollections.length > 0) {
    const placeholders = allowedCollections.map(() => "?").join(", ");
    const row = db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM content_items
         WHERE deleted_at IS NOT NULL AND collection IN (${placeholders})`,
      )
      .get(...allowedCollections) as { cnt: number };
    return row.cnt;
  }
  const row = db
    .prepare("SELECT COUNT(*) AS cnt FROM content_items WHERE deleted_at IS NOT NULL")
    .get() as { cnt: number };
  return row.cnt;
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

export function getSettingWithMeta<T = unknown>(
  key: string,
): { value: T; updatedAt: string } | null {
  const db = getDb();
  const row = db
    .prepare("SELECT value_json, updated_at FROM site_settings WHERE key = ? LIMIT 1")
    .get(key) as { value_json: string; updated_at: string } | undefined;
  if (!row) return null;
  try {
    return { value: JSON.parse(row.value_json) as T, updatedAt: row.updated_at };
  } catch {
    return null;
  }
}

export function listSettings(): { key: string; label: string; value: unknown; updatedAt: string }[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT key, label, value_json, updated_at FROM site_settings ORDER BY key ASC LIMIT 100")
    .all() as { key: string; label: string; value_json: string; updated_at: string }[];
  return rows
    .filter((r) => Object.hasOwn(SETTING_LABELS, r.key))
    .map((r) => ({
      key: r.key,
      label: SETTING_LABELS[r.key] ?? r.label,
      value: safeJson(r.value_json),
      updatedAt: r.updated_at,
    }));
}

export type UpsertSettingResult =
  | { ok: true; value: unknown; updatedAt: string }
  | { ok: false; reason: "conflict"; currentUpdatedAt: string };

export function upsertSetting(
  key: string,
  label: string,
  value: unknown,
  expectedUpdatedAt?: string,
): UpsertSettingResult {
  const db = getDb();
  return withTransaction(db, () => {
    const existing = db
      .prepare("SELECT updated_at FROM site_settings WHERE key = ? LIMIT 1")
      .get(key) as { updated_at: string } | undefined;

    if (expectedUpdatedAt && existing && existing.updated_at !== expectedUpdatedAt) {
      return {
        ok: false,
        reason: "conflict",
        currentUpdatedAt: existing.updated_at,
      } as const;
    }

    const ts = new Date().toISOString();
    if (existing) {
      const sql = expectedUpdatedAt
        ? "UPDATE site_settings SET label = ?, value_json = ?, updated_at = ? WHERE key = ? AND updated_at = ?"
        : "UPDATE site_settings SET label = ?, value_json = ?, updated_at = ? WHERE key = ?";
      const res = db
        .prepare(sql)
        .run(
          label,
          JSON.stringify(value),
          ts,
          key,
          ...(expectedUpdatedAt ? [expectedUpdatedAt] : []),
        );
      if (res.changes === 0) {
        const cur = db
          .prepare("SELECT updated_at FROM site_settings WHERE key = ? LIMIT 1")
          .get(key) as { updated_at: string } | undefined;
        return {
          ok: false,
          reason: "conflict",
          currentUpdatedAt: cur?.updated_at ?? "",
        } as const;
      }
    } else {
      db.prepare(
        "INSERT INTO site_settings (key, label, value_json, updated_at) VALUES (?, ?, ?, ?)",
      ).run(key, label, JSON.stringify(value), ts);
    }

    return { ok: true, value: getSetting(key), updatedAt: ts } as const;
  });
}

export type SubmissionAttachmentRecord = {
  filename: string;
  submissionId: string;
  formType: string;
  fieldName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

export type NewSubmissionAttachment = {
  filename: string;
  fieldName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
};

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

function generateTrackingCode(formType: string): string {
  const prefix = formType.slice(0, 3).toUpperCase();
  const tsPart = Date.now().toString(36).toUpperCase();
  const randPart = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `${prefix}-${tsPart}-${randPart}`;
}

export function createSubmission(input: {
  formType: "contact" | "survey" | "resume" | "invite_company" | "auction_bid";
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
  payload: Record<string, unknown>;
  attachmentPath?: string | null;
  attachments?: NewSubmissionAttachment[];
}): SubmissionRecord {
  const db = getDb();
  const id = crypto.randomBytes(12).toString("hex");
  const ts = new Date().toISOString();
  const cleanName = input.fullName?.trim() || null;
  const cleanEmail = input.email?.trim() || null;
  const cleanPhone = input.phone?.trim() || null;
  const cleanAttach = input.attachmentPath || null;

  return withTransaction(db, () => {
    let trackingCode = "";
    let inserted = false;
    for (let attempt = 0; attempt < 5; attempt++) {
      trackingCode = generateTrackingCode(input.formType);
      try {
        db.prepare(
          `INSERT INTO form_submissions
           (id, form_type, full_name, email, phone, payload_json, attachment_path, status, tracking_code, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'NEW', ?, ?)`,
        ).run(
          id,
          input.formType,
          cleanName,
          cleanEmail,
          cleanPhone,
          JSON.stringify(input.payload),
          cleanAttach,
          trackingCode,
          ts,
        );
        inserted = true;
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.includes("UNIQUE") || !msg.includes("tracking_code")) {
          throw err;
        }
      }
    }
    if (!inserted) {
      throw new Error("Could not generate unique tracking code");
    }

    if (input.attachments && input.attachments.length > 0) {
      const attStmt = db.prepare(
        `INSERT INTO submission_attachments
         (filename, submission_id, form_type, field_name, original_name, mime_type, size_bytes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      for (const att of input.attachments) {
        attStmt.run(
          att.filename,
          id,
          input.formType,
          att.fieldName,
          att.originalName,
          att.mimeType,
          att.sizeBytes,
          ts,
        );
      }
    }

    return {
      id,
      formType: input.formType,
      fullName: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      payload: input.payload,
      attachmentPath: cleanAttach,
      status: "NEW",
      trackingCode,
      createdAt: ts,
    };
  });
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

export function listSubmissionAttachments(submissionId: string): SubmissionAttachmentRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT filename, submission_id, form_type, field_name, original_name, mime_type, size_bytes, created_at
       FROM submission_attachments WHERE submission_id = ? ORDER BY created_at ASC`,
    )
    .all(submissionId) as {
    filename: string;
    submission_id: string;
    form_type: string;
    field_name: string;
    original_name: string;
    mime_type: string;
    size_bytes: number;
    created_at: string;
  }[];
  return rows.map((r) => ({
    filename: r.filename,
    submissionId: r.submission_id,
    formType: r.form_type,
    fieldName: r.field_name,
    originalName: r.original_name,
    mimeType: r.mime_type,
    sizeBytes: r.size_bytes,
    createdAt: r.created_at,
  }));
}

export function saveSubmissionAttachments(
  submissionId: string,
  formType: string,
  attachments: NewSubmissionAttachment[],
): void {
  if (attachments.length === 0) return;
  const db = getDb();
  const ts = new Date().toISOString();
  const stmt = db.prepare(
    `INSERT INTO submission_attachments
     (filename, submission_id, form_type, field_name, original_name, mime_type, size_bytes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const att of attachments) {
    stmt.run(
      att.filename,
      submissionId,
      formType,
      att.fieldName,
      att.originalName,
      att.mimeType,
      att.sizeBytes,
      ts,
    );
  }
}

/** Looks up owning submission strictly via submission_attachments table (or legacy exact attachment_path). */
export function findSubmissionByAttachment(filename: string): SubmissionRecord | null {
  const db = getDb();
  const joined = db
    .prepare(
      `SELECT fs.*
       FROM submission_attachments sa
       JOIN form_submissions fs ON fs.id = sa.submission_id
       WHERE sa.filename = ?
       LIMIT 1`,
    )
    .get(filename) as RawSubmissionRow | undefined;
  if (joined) return mapSubmissionRow(joined);

  const url = `/api/admin/submissions/file/${filename}`;
  const legacy = db
    .prepare("SELECT * FROM form_submissions WHERE attachment_path = ? LIMIT 1")
    .get(url) as RawSubmissionRow | undefined;
  return legacy ? mapSubmissionRow(legacy) : null;
}

type SubmissionFilterOptions = {
  formType?: string;
  allowedTypes?: string[];
  status?: string;
};

function buildSubmissionsWhere(options?: SubmissionFilterOptions) {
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
  return {
    where: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "",
    params,
  };
}

export function listSubmissions(
  options?: SubmissionFilterOptions & { limit?: number; offset?: number },
): SubmissionRecord[] {
  if (options?.allowedTypes && options.allowedTypes.length === 0) {
    return [];
  }
  const db = getDb();
  const { where, params } = buildSubmissionsWhere(options);
  const limit = clampLimit(options?.limit, 150, 500);
  const offset = clampOffset(options?.offset);

  const rows = db
    .prepare(`SELECT * FROM form_submissions ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset) as RawSubmissionRow[];

  return rows.map(mapSubmissionRow);
}

export function countSubmissions(options?: SubmissionFilterOptions): number {
  if (options?.allowedTypes && options.allowedTypes.length === 0) {
    return 0;
  }
  const db = getDb();
  const { where, params } = buildSubmissionsWhere(options);
  const row = db
    .prepare(`SELECT COUNT(*) AS cnt FROM form_submissions ${where}`)
    .get(...params) as { cnt: number };
  return row.cnt;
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
  ip: string | null;
  createdAt: string;
};

export function logAudit(input: {
  user: AdminUser | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  ip?: string | null;
}) {
  try {
    const db = getDb();
    const id = crypto.randomBytes(10).toString("hex");
    const ts = new Date().toISOString();
    db.prepare(
      `INSERT INTO audit_logs
       (id, user_id, username, display_name, action, entity_type, entity_id, summary, ip, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      input.user?.id ?? null,
      input.user?.username ?? null,
      input.user?.displayName ?? null,
      input.action,
      input.entityType,
      input.entityId ?? null,
      input.summary.slice(0, 240),
      input.ip ? input.ip.slice(0, 64) : null,
      ts,
    );
  } catch (err) {
    console.error("[KPRC_AUDIT_ERROR]", input.action, err instanceof Error ? err.message : err);
  }
}

export function listAuditLogs(options?: {
  action?: string;
  limit?: number;
  offset?: number;
}): AuditLogRecord[] {
  const db = getDb();
  const limit = clampLimit(options?.limit, 150, 500);
  const offset = clampOffset(options?.offset);
  const rows = options?.action
    ? (db
        .prepare("SELECT * FROM audit_logs WHERE action = ? ORDER BY created_at DESC LIMIT ? OFFSET ?")
        .all(options.action, limit, offset) as {
        id: string;
        user_id: string | null;
        username: string | null;
        display_name: string | null;
        action: string;
        entity_type: string;
        entity_id: string | null;
        summary: string;
        ip: string | null;
        created_at: string;
      }[])
    : (db
        .prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ? OFFSET ?")
        .all(limit, offset) as {
        id: string;
        user_id: string | null;
        username: string | null;
        display_name: string | null;
        action: string;
        entity_type: string;
        entity_id: string | null;
        summary: string;
        ip: string | null;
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
    ip: r.ip ?? null,
    createdAt: r.created_at,
  }));
}

export function countAuditLogs(options?: { action?: string }): number {
  const db = getDb();
  const row = options?.action
    ? (db
        .prepare("SELECT COUNT(*) AS cnt FROM audit_logs WHERE action = ?")
        .get(options.action) as { cnt: number })
    : (db.prepare("SELECT COUNT(*) AS cnt FROM audit_logs").get() as { cnt: number });
  return row.cnt;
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
