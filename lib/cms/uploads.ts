import crypto from "node:crypto";
import path from "node:path";
import { writeFile, unlink } from "node:fs/promises";
import { existsSync, mkdirSync } from "node:fs";
import { getDb, PRIVATE_UPLOADS_DIR, UPLOADS_DIR } from "./db";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export const PRIVATE_SUBMISSION_FILE_PREFIX = "/api/admin/submissions/file/";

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

const ALLOWED_SUBMISSION_EXT = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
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

export type ValidatedUpload = {
  ext: string;
  mimeType: string;
  originalName: string;
  sizeBytes: number;
  buffer: Buffer;
};

function matchesFileSignature(ext: string, buf: Buffer): boolean {
  if (buf.length < 4) return false;
  switch (ext) {
    case ".jpg":
    case ".jpeg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case ".png":
      return (
        buf.length >= 8 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    case ".gif": {
      const head = buf.subarray(0, 6).toString("ascii");
      return head === "GIF87a" || head === "GIF89a";
    }
    case ".webp":
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case ".pdf":
      return buf.subarray(0, 16).toString("ascii").includes("%PDF-");
    case ".doc": {
      const isOle2 =
        buf.length >= 8 &&
        buf[0] === 0xd0 &&
        buf[1] === 0xcf &&
        buf[2] === 0x11 &&
        buf[3] === 0xe0 &&
        buf[4] === 0xa1 &&
        buf[5] === 0xb1 &&
        buf[6] === 0x1a &&
        buf[7] === 0xe1;
      const isRtf = buf.subarray(0, 5).toString("ascii") === "{\\rtf";
      return isOle2 || isRtf;
    }
    case ".docx":
      return (
        buf[0] === 0x50 &&
        buf[1] === 0x4b &&
        (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07) &&
        (buf[3] === 0x04 || buf[3] === 0x06 || buf[3] === 0x08)
      );
    case ".svg": {
      const sample = buf.subarray(0, Math.min(buf.length, 2048));
      if (sample.includes(0x00)) return false;
      const text = sample.toString("utf8").trimStart().toLowerCase();
      return text.includes("<svg");
    }
    default:
      return false;
  }
}

export async function validateUploadCandidate(
  file: File,
  options?: { allowSvg?: boolean },
): Promise<{ ok: true; data: ValidatedUpload } | { ok: false; error: string }> {
  if (!file || file.size === 0) {
    return { ok: false, error: "فایل انتخاب‌شده خالی است." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "حجم فایل نباید بیشتر از ۱۰ مگابایت باشد." };
  }

  const allowSvg = options?.allowSvg ?? true;
  const allowed = allowSvg ? ALLOWED_EXT : ALLOWED_SUBMISSION_EXT;
  const ext = path.extname(file.name).toLowerCase();
  if (!allowed.has(ext)) {
    return {
      ok: false,
      error: allowSvg
        ? "فرمت فایل مجاز نیست (jpg, png, webp, gif, svg, pdf, doc, docx)."
        : "فرمت فایل مجاز نیست (jpg, png, webp, gif, pdf, doc, docx).",
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!matchesFileSignature(ext, buffer)) {
    return { ok: false, error: "محتوای فایل با پسوند آن مطابقت ندارد یا فایل آسیب دیده است." };
  }

  return {
    ok: true,
    data: {
      ext,
      mimeType: MIME_BY_EXT[ext] ?? "application/octet-stream",
      originalName: path.basename(file.name).slice(0, 120),
      sizeBytes: buffer.length,
      buffer,
    },
  };
}

export async function saveUploadedFile(file: File): Promise<
  { ok: true; record: UploadRecord } | { ok: false; error: string }
> {
  const checked = await validateUploadCandidate(file, { allowSvg: true });
  if (!checked.ok) return checked;

  const { ext, mimeType, originalName, sizeBytes, buffer } = checked.data;
  const db = getDb();
  const id = crypto.randomBytes(10).toString("hex");
  const filename = `${Date.now().toString(36)}-${id}${ext}`;
  const dest = path.join(UPLOADS_DIR, filename);
  await writeFile(dest, buffer);

  const ts = new Date().toISOString();
  db.prepare(
    `INSERT INTO uploads (id, filename, original_name, mime_type, size_bytes, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, filename, originalName, mimeType, sizeBytes, ts);

  return {
    ok: true,
    record: {
      id,
      filename,
      url: `/api/uploads/${filename}`,
      originalName,
      mimeType,
      sizeBytes,
      createdAt: ts,
    },
  };
}

export async function savePrivateSubmissionFile(
  validated: ValidatedUpload,
): Promise<{ filename: string; url: string; mimeType: string; sizeBytes: number }> {
  getDb();
  mkdirSync(PRIVATE_UPLOADS_DIR, { recursive: true });
  const id = crypto.randomBytes(12).toString("hex");
  const filename = `sub-${Date.now().toString(36)}-${id}${validated.ext}`;
  const dest = path.join(PRIVATE_UPLOADS_DIR, filename);
  await writeFile(dest, validated.buffer);

  return {
    filename,
    url: `${PRIVATE_SUBMISSION_FILE_PREFIX}${filename}`,
    mimeType: validated.mimeType,
    sizeBytes: validated.sizeBytes,
  };
}

export async function deletePrivateSubmissionFile(urlOrFilename: string): Promise<void> {
  if (!urlOrFilename) return;
  let rawName = urlOrFilename;
  if (rawName.startsWith(PRIVATE_SUBMISSION_FILE_PREFIX)) {
    rawName = rawName.slice(PRIVATE_SUBMISSION_FILE_PREFIX.length);
  } else if (rawName.includes("/")) {
    // Only clean up files owned by PRIVATE_UPLOADS_DIR; leave legacy public /api/uploads/ untouched
    return;
  }
  const safeName = path.basename(rawName);
  if (!safeName || safeName !== rawName || safeName.includes("..")) return;
  const full = path.join(PRIVATE_UPLOADS_DIR, safeName);
  if (existsSync(full)) {
    await unlink(full).catch(() => {});
  }
}

export function listUploads(limit = 100, offset = 0): UploadRecord[] {
  const db = getDb();
  const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(Math.trunc(limit), 1), 300) : 100;
  const safeOffset = Number.isFinite(offset) ? Math.max(Math.trunc(offset), 0) : 0;
  const rows = db
    .prepare("SELECT * FROM uploads ORDER BY created_at DESC LIMIT ? OFFSET ?")
    .all(safeLimit, safeOffset) as {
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

export function countUploads(): number {
  const db = getDb();
  const row = db.prepare("SELECT COUNT(*) AS cnt FROM uploads").get() as { cnt: number };
  return row.cnt;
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
