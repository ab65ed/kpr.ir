import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb } from "./db";
import type { CollectionKey } from "./collections";

export type AdminRole = "admin" | "editor" | "hr" | "procurement" | "viewer";

export const ROLE_LABELS: Record<AdminRole, string> = {
  admin: "مدیر ارشد سامانه",
  editor: "سردبیر محتوا",
  hr: "منابع انسانی",
  procurement: "تدارکات و پیمان‌ها",
  viewer: "ناظر (فقط مشاهده)",
};

export const VALID_ROLES = new Set<string>(Object.keys(ROLE_LABELS));

const HR_COLLECTIONS = new Set<string>(["jobs", "job_benefits", "events", "announcements"]);
const PROCUREMENT_COLLECTIONS = new Set<string>(["auctions", "events", "announcements"]);

export const ALL_SUBMISSION_TYPES = [
  "contact",
  "survey",
  "resume",
  "invite_company",
  "auction_bid",
] as const;

export type SubmissionType = (typeof ALL_SUBMISSION_TYPES)[number];

const HR_SUBMISSIONS = new Set<string>(["resume"]);
const PROCUREMENT_SUBMISSIONS = new Set<string>(["auction_bid", "invite_company"]);

export function canManageUsers(role: string): boolean {
  return role === "admin";
}

export function canPurge(role: string): boolean {
  return role === "admin";
}

export function canEditSettings(role: string): boolean {
  return role === "admin" || role === "editor";
}

export function canEditSubmissions(role: string): boolean {
  return role !== "viewer";
}

export function allowedSubmissionTypes(role: string): SubmissionType[] {
  if (role === "admin" || role === "editor" || role === "viewer") {
    return [...ALL_SUBMISSION_TYPES];
  }
  if (role === "hr") return ["resume"];
  if (role === "procurement") return ["auction_bid", "invite_company"];
  return [];
}

export function canAccessSubmissionType(role: string, formType: string): boolean {
  if (role === "admin" || role === "editor" || role === "viewer") return true;
  if (role === "hr") return HR_SUBMISSIONS.has(formType);
  if (role === "procurement") return PROCUREMENT_SUBMISSIONS.has(formType);
  return false;
}

export function canEditSubmissionType(role: string, formType: string): boolean {
  if (role === "viewer") return false;
  return canAccessSubmissionType(role, formType);
}

export function canUpload(role: string): boolean {
  return role !== "viewer";
}

export function canEditCollection(role: string, collection: CollectionKey): boolean {
  if (role === "admin" || role === "editor") return true;
  if (role === "hr") return HR_COLLECTIONS.has(collection);
  if (role === "procurement") return PROCUREMENT_COLLECTIONS.has(collection);
  return false;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export const SESSION_COOKIE = "kprc_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export type AdminUser = {
  id: string;
  username: string;
  displayName: string;
  role: string;
};

export type AdminUserRecord = AdminUser & {
  isActive: boolean;
  createdAt: string;
};

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function authenticateUser(username: string, password: string): AdminUser | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, username, password_hash, display_name, role, is_active
       FROM admin_users WHERE username = ? LIMIT 1`,
    )
    .get(username.trim()) as
    | {
        id: string;
        username: string;
        password_hash: string;
        display_name: string;
        role: string;
        is_active: number;
      }
    | undefined;

  if (!row || !row.is_active || !verifyPassword(password, row.password_hash)) return null;
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
  };
}

export function createSession(userId: string): { token: string; expiresAt: string } {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  const createdAt = new Date().toISOString();

  db.prepare("DELETE FROM admin_sessions WHERE expires_at < ?").run(createdAt);
  db.prepare(
    `INSERT INTO admin_sessions (token_hash, user_id, expires_at, created_at)
     VALUES (?, ?, ?, ?)`,
  ).run(hashToken(token), userId, expiresAt, createdAt);

  return { token, expiresAt };
}

export function destroySession(token: string | undefined) {
  if (!token) return;
  const db = getDb();
  db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").run(hashToken(token));
}

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.role, u.is_active, s.expires_at
       FROM admin_sessions s
       JOIN admin_users u ON u.id = s.user_id
       WHERE s.token_hash = ? LIMIT 1`,
    )
    .get(hashToken(token)) as
    | {
        id: string;
        username: string;
        display_name: string;
        role: string;
        is_active: number;
        expires_at: string;
      }
    | undefined;

  if (!row || !row.is_active) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").run(hashToken(token));
    return null;
  }

  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
  };
}

export async function requireAdmin(): Promise<
  { user: AdminUser; error?: undefined } | { user?: undefined; error: NextResponse }
> {
  const user = await getCurrentAdmin();
  if (!user) {
    return {
      error: NextResponse.json({ error: "احراز هویت الزامی است." }, { status: 401 }),
    };
  }
  return { user };
}

export function forbiddenResponse(message = "سطح دسترسی شما برای انجام این عملیات کافی نیست.") {
  return NextResponse.json({ error: message }, { status: 403 });
}

export function changeAdminPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): { ok: true } | { ok: false; error: string } {
  if (newPassword.length < 8) {
    return { ok: false, error: "رمز عبور جدید باید حداقل ۸ کاراکتر باشد." };
  }
  const db = getDb();
  const row = db
    .prepare("SELECT password_hash FROM admin_users WHERE id = ? LIMIT 1")
    .get(userId) as { password_hash: string } | undefined;

  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    return { ok: false, error: "رمز عبور فعلی نادرست است." };
  }

  db.prepare("UPDATE admin_users SET password_hash = ? WHERE id = ?").run(
    hashPassword(newPassword),
    userId,
  );
  return { ok: true };
}

export function listAdminUsers(): AdminUserRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, username, display_name, role, is_active, created_at
       FROM admin_users ORDER BY created_at ASC`,
    )
    .all() as {
    id: string;
    username: string;
    display_name: string;
    role: string;
    is_active: number;
    created_at: string;
  }[];
  return rows.map((r) => ({
    id: r.id,
    username: r.username,
    displayName: r.display_name,
    role: r.role,
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
  }));
}

export function createAdminUser(input: {
  username: string;
  password: string;
  displayName: string;
  role: string;
}): { ok: true; user: AdminUserRecord } | { ok: false; error: string } {
  const username = input.username.trim().toLowerCase();
  const displayName = input.displayName.trim();
  const role = VALID_ROLES.has(input.role) ? input.role : "editor";

  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    return { ok: false, error: "نام کاربری باید بین ۳ تا ۳۲ کاراکتر انگلیسی، عدد یا ._- باشد." };
  }
  if (!displayName) {
    return { ok: false, error: "نام نمایشی الزامی است." };
  }
  if (input.password.length < 8) {
    return { ok: false, error: "رمز عبور باید حداقل ۸ کاراکتر باشد." };
  }

  const db = getDb();
  const exists = db
    .prepare("SELECT id FROM admin_users WHERE username = ? LIMIT 1")
    .get(username) as { id: string } | undefined;
  if (exists) {
    return { ok: false, error: "این نام کاربری قبلاً ثبت شده است." };
  }

  const id = `usr-${crypto.randomBytes(6).toString("hex")}`;
  const ts = new Date().toISOString();
  db.prepare(
    `INSERT INTO admin_users (id, username, password_hash, display_name, role, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, 1, ?)`,
  ).run(id, username, hashPassword(input.password), displayName, role, ts);

  return {
    ok: true,
    user: { id, username, displayName, role, isActive: true, createdAt: ts },
  };
}

export function updateAdminUser(
  id: string,
  input: { displayName?: string; role?: string; isActive?: boolean; newPassword?: string },
  actorId: string,
): { ok: true; user: AdminUserRecord } | { ok: false; error: string } {
  const db = getDb();
  const existing = db
    .prepare("SELECT id, username, display_name, role, is_active, created_at FROM admin_users WHERE id = ? LIMIT 1")
    .get(id) as
    | { id: string; username: string; display_name: string; role: string; is_active: number; created_at: string }
    | undefined;
  if (!existing) return { ok: false, error: "کاربر یافت نشد." };

  const nextRole = input.role && VALID_ROLES.has(input.role) ? input.role : existing.role;
  const nextActive = input.isActive !== undefined ? (input.isActive ? 1 : 0) : existing.is_active;
  const nextName = input.displayName?.trim() || existing.display_name;

  if (existing.id === actorId && (!nextActive || nextRole !== "admin")) {
    return { ok: false, error: "امکان غیرفعال کردن یا کاهش دسترسی حساب کاربری خودتان وجود ندارد." };
  }
  if (existing.role === "admin" && existing.is_active && (nextRole !== "admin" || !nextActive)) {
    const cnt = db
      .prepare("SELECT COUNT(*) AS cnt FROM admin_users WHERE role = 'admin' AND is_active = 1")
      .get() as { cnt: number };
    if (cnt.cnt <= 1) {
      return { ok: false, error: "حداقل یک مدیر ارشد فعال باید در سامانه باقی بماند." };
    }
  }
  if (input.newPassword && input.newPassword.length < 8) {
    return { ok: false, error: "رمز عبور جدید باید حداقل ۸ کاراکتر باشد." };
  }

  if (input.newPassword) {
    db.prepare(
      "UPDATE admin_users SET display_name = ?, role = ?, is_active = ?, password_hash = ? WHERE id = ?",
    ).run(nextName, nextRole, nextActive, hashPassword(input.newPassword), id);
  } else {
    db.prepare(
      "UPDATE admin_users SET display_name = ?, role = ?, is_active = ? WHERE id = ?",
    ).run(nextName, nextRole, nextActive, id);
  }
  if (!nextActive) {
    db.prepare("DELETE FROM admin_sessions WHERE user_id = ?").run(id);
  }

  return {
    ok: true,
    user: {
      id: existing.id,
      username: existing.username,
      displayName: nextName,
      role: nextRole,
      isActive: Boolean(nextActive),
      createdAt: existing.created_at,
    },
  };
}

export function deleteAdminUser(id: string, actorId: string): { ok: true } | { ok: false; error: string } {
  if (id === actorId) {
    return { ok: false, error: "امکان حذف حساب کاربری فعال خودتان وجود ندارد." };
  }
  const db = getDb();
  const existing = db
    .prepare("SELECT role, is_active FROM admin_users WHERE id = ? LIMIT 1")
    .get(id) as { role: string; is_active: number } | undefined;
  if (!existing) return { ok: false, error: "کاربر یافت نشد." };

  if (existing.role === "admin" && existing.is_active) {
    const cnt = db
      .prepare("SELECT COUNT(*) AS cnt FROM admin_users WHERE role = 'admin' AND is_active = 1")
      .get() as { cnt: number };
    if (cnt.cnt <= 1) {
      return { ok: false, error: "حداقل یک مدیر ارشد فعال باید در سامانه باقی بماند." };
    }
  }

  db.prepare("DELETE FROM admin_users WHERE id = ?").run(id);
  return { ok: true };
}

export function secureCookieOptions(expiresAt: string) {
  const envVal = process.env.KPRC_SECURE_COOKIE;
  const isHttps =
    envVal !== undefined ? envVal === "1" : process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    expires: new Date(expiresAt),
  };
}
