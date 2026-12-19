import crypto from "node:crypto";
import path from "node:path";
import { writeFile, unlink } from "node:fs/promises";
import { existsSync } from "node:fs";
import { getDb, UPLOADS_DIR } from "./db";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXT = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".svg",
  ".pdf",
  ".doc",
  ".docx",
]);

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export type UploadRecord = {
  id: string;
  filename: string;
  url: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

export async function saveUploadedFile(file: File): Promise<
  { ok: true; record: UploadRecord } | { ok: false; error: string }
> {
  if (!file || file.size === 0) {
    return { ok: false, error: "فایل انتخاب‌شده خالی است." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "حجم فایل نباید بیشتر از ۱۰ مگابایت باشد." };
  }
  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED_EXT.has(ext)) {
    return { ok: false, error: "فرمت فایل مجاز نیست (jpg, png, webp, gif, svg, pdf, doc, docx)." };
  }

  const id = crypto.randomBytes(10).toString("hex");
  const filename = `${Date.now().toString(36)}-${id}${ext}`;
  const dest = path.join(UPLOADS_DIR, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(dest, buffer);

  const mimeType = MIME_BY_EXT[ext] ?? "application/octet-stream";
  const ts = new Date().toISOString();
  const originalName = path.basename(file.name).slice(0, 120);

  const db = getDb();
  db.prepare(
    `INSERT INTO uploads (id, filename, original_name, mime_type, size_bytes, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, filename, originalName, mimeType, file.size, ts);

  return {
    ok: true,
    record: {
      id,
      filename,
      url: `/api/uploads/${filename}`,
      originalName,
      mimeType,
      sizeBytes: file.size,
      createdAt: ts,
    },
  };
}

export function listUploads(limit = 100): UploadRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM uploads ORDER BY created_at DESC LIMIT ?")
    .all(Math.min(Math.max(limit, 1), 300)) as {
    id: string;
    filename: string;
    original_name: string;
    mime_type: string;
    size_bytes: number;
    created_at: string;
  }[];
  return rows.map((r) => ({
    id: r.id,
    filename: r.filename,
    url: `/api/uploads/${r.filename}`,
    originalName: r.original_name,
    mimeType: r.mime_type,
    sizeBytes: r.size_bytes,
    createdAt: r.created_at,
  }));
}

export async function deleteUpload(id: string): Promise<boolean> {
  const db = getDb();
  const row = db
    .prepare("SELECT filename FROM uploads WHERE id = ? LIMIT 1")
    .get(id) as { filename: string } | undefined;
  if (!row) return false;

  const safeFile = path.basename(row.filename);
  const full = path.join(UPLOADS_DIR, safeFile);
  if (existsSync(full)) {
    await unlink(full).catch(() => {});
  }
  const res = db.prepare("DELETE FROM uploads WHERE id = ?").run(id);
  return res.changes > 0;
}

export function getUploadMime(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return MIME_BY_EXT[ext] ?? "application/octet-stream";
}
