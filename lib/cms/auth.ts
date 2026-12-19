import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb } from "./db";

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

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function authenticateUser(username: string, password: string): AdminUser | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, username, password_hash, display_name, role
       FROM admin_users WHERE username = ? LIMIT 1`,
    )
    .get(username.trim()) as
    | { id: string; username: string; password_hash: string; display_name: string; role: string }
    | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) return null;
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

  // Prune expired sessions lazily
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
      `SELECT u.id, u.username, u.display_name, u.role, s.expires_at
       FROM admin_sessions s
       JOIN admin_users u ON u.id = s.user_id
       WHERE s.token_hash = ? LIMIT 1`,
    )
    .get(hashToken(token)) as
    | { id: string; username: string; display_name: string; role: string; expires_at: string }
    | undefined;

  if (!row) return null;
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
  // Revoke other sessions? Keep current session intact for smooth UX.
  return { ok: true };
}

export function secureCookieOptions(expiresAt: string) {
  const isHttps = process.env.KPRC_SECURE_COOKIE === "1";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    expires: new Date(expiresAt),
  };
}
