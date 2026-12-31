import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb } from "./db";
import {
  ALL_SETTING_KEYS,
  ALL_SUBMISSION_TYPES,
  SYSTEM_ROLE_SEEDS,
  allowedCollectionsFor,
  allowedSubmissionTypesFor,
  canDeleteMedia,
  canManageCollection,
  canManageRolesPerm,
  canManageSetting,
  canManageSubmissionType,
  canManageUsersPerm,
  canPurgeTrash,
  canRestoreTrash,
  canUploadMedia,
  canViewAudit,
  canViewCollection,
  canViewMedia,
  canViewSetting,
  canViewSubmissionType,
  canViewTrash,
  createEmptyPermissions,
  createSuperAdminPermissions,
  getCollectionAccess,
  getSettingAccess,
  getSubmissionAccess,
  isSuperAdmin,
  normalizePermissions,
  type AccessLevel,
  type MediaAccess,
  type RoleDefinition,
  type RolePermissions,
  type SubmissionType,
  type TrashAccess,
} from "./permissions";
import { COLLECTIONS } from "./collections";

export {
  ALL_SUBMISSION_TYPES,
  allowedCollectionsFor,
  allowedSubmissionTypesFor,
  canDeleteMedia,
  canManageCollection,
  canManageRolesPerm,
  canManageSetting,
  canManageSubmissionType,
  canManageUsersPerm,
  canPurgeTrash,
  canRestoreTrash,
  canUploadMedia,
  canViewAudit,
  canViewCollection,
  canViewMedia,
  canViewSetting,
  canViewSubmissionType,
  canViewTrash,
  isSuperAdmin,
  type RoleDefinition,
  type RolePermissions,
  type SubmissionType,
};

export type AdminUser = {
  id: string;
  username: string;
  displayName: string;
  role: string;
  roleName: string;
  permissions: RolePermissions;
};

export type AdminUserRecord = {
  id: string;
  username: string;
  displayName: string;
  role: string;
  roleName: string;
  isActive: boolean;
  createdAt: string;
};

type RawRoleRow = {
  slug: string;
  name: string;
  description: string;
  is_system: number;
  permissions_json: string;
  created_at: string;
  updated_at: string;
  user_count?: number;
};

function parseRolePermissions(rawJson: string, slug: string): RolePermissions {
  if (slug === "admin") return createSuperAdminPermissions();
  try {
    return normalizePermissions(JSON.parse(rawJson), false);
  } catch {
    return createEmptyPermissions();
  }
}

function mapRoleRow(r: RawRoleRow): RoleDefinition {
  return {
    slug: r.slug,
    name: r.name,
    description: r.description ?? "",
    isSystem: Boolean(r.is_system),
    permissions: parseRolePermissions(r.permissions_json, r.slug),
    userCount: r.user_count !== undefined ? Number(r.user_count) : undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function listRoles(): RoleDefinition[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT r.*, COUNT(u.id) AS user_count
       FROM admin_roles r
       LEFT JOIN admin_users u ON u.role = r.slug
       GROUP BY r.slug
       ORDER BY r.is_system DESC, r.created_at ASC`,
    )
    .all() as RawRoleRow[];
  return rows.map(mapRoleRow);
}

export function getRoleBySlug(slug: string): RoleDefinition | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT r.*, (SELECT COUNT(*) FROM admin_users u WHERE u.role = r.slug) AS user_count
       FROM admin_roles r WHERE r.slug = ? LIMIT 1`,
    )
    .get(slug.trim().toLowerCase()) as RawRoleRow | undefined;
  return row ? mapRoleRow(row) : null;
}

export function resolveRole(roleSlug: string): { roleName: string; permissions: RolePermissions } {
  const found = getRoleBySlug(roleSlug);
  if (found) {
    return { roleName: found.name, permissions: found.permissions };
  }
  if (roleSlug === "admin") {
    return { roleName: "مدیر ارشد سامانه", permissions: createSuperAdminPermissions() };
  }
  return { roleName: roleSlug, permissions: createEmptyPermissions() };
}

const ACCESS_RANK: Record<AccessLevel, number> = { none: 0, view: 1, manage: 2 };
const MEDIA_RANK: Record<MediaAccess, number> = { none: 0, view: 1, upload: 2, manage: 3 };
const TRASH_RANK: Record<TrashAccess, number> = { none: 0, view: 1, restore: 2, purge: 3 };

/** Prevents privilege escalation: a non-super-admin cannot grant rights exceeding their own. */
function exceedsActorPermissions(actor: RolePermissions, target: RolePermissions): boolean {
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

export function createRole(
  input: {
    slug: string;
    name: string;
    description?: string;
    permissions: unknown;
  },
  actor: AdminUser,
): { ok: true; role: RoleDefinition } | { ok: false; error: string } {
  const slug = input.slug.trim().toLowerCase();
  const name = input.name.trim();
  const description = String(input.description ?? "").trim().slice(0, 240);

  if (!/^[a-z0-9][a-z0-9_-]{1,31}$/.test(slug)) {
    return {
      ok: false,
      error: "شناسه نقش باید بین ۲ تا ۳۲ کاراکتر شامل حروف کوچک انگلیسی، عدد، خط تیره یا زیرخط باشد.",
    };
  }
  if (!name || name.length > 64) {
    return { ok: false, error: "نام فارسی نقش الزامی است (حداکثر ۶۴ کاراکتر)." };
  }

  const normalized = normalizePermissions(input.permissions, false);
  // Custom roles cannot become immutable super-admin unless created by super-admin explicitly
  if (normalized.isSuperAdmin && !actor.permissions.isSuperAdmin) {
    return { ok: false, error: "اعطای دسترسی مدیر کل فقط توسط مدیر ارشد سامانه مجاز است." };
  }
  if (exceedsActorPermissions(actor.permissions, normalized)) {
    return { ok: false, error: "امکان اعطای سطح دسترسی بالاتر از دسترسی‌های خودتان وجود ندارد." };
  }

  const db = getDb();
  const exists = db.prepare("SELECT slug FROM admin_roles WHERE slug = ? LIMIT 1").get(slug) as
    | { slug: string }
    | undefined;
  if (exists) {
    return { ok: false, error: "نقشی با این شناسه قبلاً تعریف شده است." };
  }

  const ts = new Date().toISOString();
  db.prepare(
    `INSERT INTO admin_roles (slug, name, description, is_system, permissions_json, created_at, updated_at)
     VALUES (?, ?, ?, 0, ?, ?, ?)`,
  ).run(slug, name, description, JSON.stringify(normalized), ts, ts);

  return {
    ok: true,
    role: {
      slug,
      name,
      description,
      isSystem: false,
      permissions: normalized,
      userCount: 0,
      createdAt: ts,
      updatedAt: ts,
    },
  };
}

export function updateRole(
  slugRaw: string,
  input: {
    name?: string;
    description?: string;
    permissions?: unknown;
    resetToDefault?: boolean;
  },
  actor: AdminUser,
): { ok: true; role: RoleDefinition } | { ok: false; error: string } {
  const slug = slugRaw.trim().toLowerCase();
  const existing = getRoleBySlug(slug);
  if (!existing) return { ok: false, error: "نقش مورد نظر یافت نشد." };

  if (slug === "admin") {
    return { ok: false, error: "سطوح دسترسی نقش «مدیر ارشد سامانه» غیرقابل تغییر است." };
  }

  const nextName = input.name !== undefined ? input.name.trim() : existing.name;
  if (!nextName || nextName.length > 64) {
    return { ok: false, error: "نام فارسی نقش الزامی است (حداکثر ۶۴ کاراکتر)." };
  }
  const nextDesc =
    input.description !== undefined
      ? String(input.description).trim().slice(0, 240)
      : existing.description;

  let nextPerms = existing.permissions;
  if (input.resetToDefault) {
    const seed = SYSTEM_ROLE_SEEDS.find((s) => s.slug === slug);
    if (!seed) return { ok: false, error: "این نقش پیش‌فرض سیستمی ندارد." };
    nextPerms = normalizePermissions(seed.permissions, false);
  } else if (input.permissions !== undefined) {
    nextPerms = normalizePermissions(input.permissions, false);
  }

  if (nextPerms.isSuperAdmin && !actor.permissions.isSuperAdmin) {
    return { ok: false, error: "اعطای دسترسی مدیر کل فقط توسط مدیر ارشد سامانه مجاز است." };
  }
  if (exceedsActorPermissions(actor.permissions, nextPerms)) {
    return { ok: false, error: "امکان اعطای سطح دسترسی بالاتر از دسترسی‌های خودتان وجود ندارد." };
  }

  const ts = new Date().toISOString();
  const db = getDb();
  db.prepare(
    `UPDATE admin_roles
     SET name = ?, description = ?, permissions_json = ?, updated_at = ?
     WHERE slug = ?`,
  ).run(nextName, nextDesc, JSON.stringify(nextPerms), ts, slug);

  return {
    ok: true,
    role: {
      ...existing,
      name: nextName,
      description: nextDesc,
      permissions: nextPerms,
      updatedAt: ts,
    },
  };
}

export function deleteRole(
  slugRaw: string,
): { ok: true; deletedName: string } | { ok: false; error: string } {
  const slug = slugRaw.trim().toLowerCase();
  const existing = getRoleBySlug(slug);
  if (!existing) return { ok: false, error: "نقش مورد نظر یافت نشد." };
  if (existing.isSystem) {
    return { ok: false, error: "نقش‌های پیش‌فرض سامانه قابل حذف نیستند." };
  }
  if ((existing.userCount ?? 0) > 0) {
    return {
      ok: false,
      error: `این نقش به ${existing.userCount} کاربر اختصاص دارد. ابتدا نقش کاربران مرتبط را تغییر دهید.`,
    };
  }

  const db = getDb();
  db.prepare("DELETE FROM admin_roles WHERE slug = ?").run(slug);
  return { ok: true, deletedName: existing.name };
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
  const { roleName, permissions } = resolveRole(row.role);
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    roleName,
    permissions,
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

  const { roleName, permissions } = resolveRole(row.role);
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    roleName,
    permissions,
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
      `SELECT u.id, u.username, u.display_name, u.role, u.is_active, u.created_at,
              COALESCE(r.name, u.role) AS role_name
       FROM admin_users u
       LEFT JOIN admin_roles r ON r.slug = u.role
       ORDER BY u.created_at ASC`,
    )
    .all() as {
    id: string;
    username: string;
    display_name: string;
    role: string;
    role_name: string;
    is_active: number;
    created_at: string;
  }[];
  return rows.map((r) => ({
    id: r.id,
    username: r.username,
    displayName: r.display_name,
    role: r.role,
    roleName: r.role_name,
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
  }));
}

function countActiveSuperAdmins(db: ReturnType<typeof getDb>): number {
  const rows = db
    .prepare(
      `SELECT u.role, r.permissions_json
       FROM admin_users u
       LEFT JOIN admin_roles r ON r.slug = u.role
       WHERE u.is_active = 1`,
    )
    .all() as { role: string; permissions_json: string | null }[];
  let cnt = 0;
  for (const r of rows) {
    if (r.role === "admin") {
      cnt++;
      continue;
    }
    if (r.permissions_json) {
      const p = parseRolePermissions(r.permissions_json, r.role);
      if (p.isSuperAdmin) cnt++;
    }
  }
  return cnt;
}

export function createAdminUser(
  input: {
    username: string;
    password: string;
    displayName: string;
    role: string;
  },
  actor?: AdminUser,
): { ok: true; user: AdminUserRecord } | { ok: false; error: string } {
  const username = input.username.trim().toLowerCase();
  const displayName = input.displayName.trim();
  const roleSlug = input.role.trim().toLowerCase();

  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    return { ok: false, error: "نام کاربری باید بین ۳ تا ۳۲ کاراکتر انگلیسی، عدد یا ._- باشد." };
  }
  if (!displayName) {
    return { ok: false, error: "نام نمایشی الزامی است." };
  }
  if (input.password.length < 8) {
    return { ok: false, error: "رمز عبور باید حداقل ۸ کاراکتر باشد." };
  }

  const targetRole = getRoleBySlug(roleSlug);
  if (!targetRole) {
    return { ok: false, error: "نقش انتخاب‌شده در سامانه تعریف نشده است." };
  }
  if (actor && !actor.permissions.isSuperAdmin && targetRole.permissions.isSuperAdmin) {
    return { ok: false, error: "ایجاد کاربر با نقش مدیر کل فقط توسط مدیر ارشد سامانه مجاز است." };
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
  ).run(id, username, hashPassword(input.password), displayName, targetRole.slug, ts);

  return {
    ok: true,
    user: {
      id,
      username,
      displayName,
      role: targetRole.slug,
      roleName: targetRole.name,
      isActive: true,
      createdAt: ts,
    },
  };
}

export function updateAdminUser(
  id: string,
  input: { displayName?: string; role?: string; isActive?: boolean; newPassword?: string },
  actor: AdminUser,
): { ok: true; user: AdminUserRecord } | { ok: false; error: string } {
  const db = getDb();
  const existing = db
    .prepare("SELECT id, username, display_name, role, is_active, created_at FROM admin_users WHERE id = ? LIMIT 1")
    .get(id) as
    | { id: string; username: string; display_name: string; role: string; is_active: number; created_at: string }
    | undefined;
  if (!existing) return { ok: false, error: "کاربر یافت نشد." };

  const existingRole = resolveRole(existing.role);
  const nextRoleSlug = input.role ? input.role.trim().toLowerCase() : existing.role;
  const targetRole = getRoleBySlug(nextRoleSlug);
  if (!targetRole) {
    return { ok: false, error: "نقش انتخاب‌شده معتبر نیست." };
  }

  if (!actor.permissions.isSuperAdmin && (existingRole.permissions.isSuperAdmin || targetRole.permissions.isSuperAdmin)) {
    return { ok: false, error: "ویرایش یا انتساب نقش مدیر کل فقط توسط مدیر ارشد سامانه مجاز است." };
  }

  const nextActive = input.isActive !== undefined ? (input.isActive ? 1 : 0) : existing.is_active;
  const nextName = input.displayName?.trim() || existing.display_name;

  if (existing.id === actor.id && (!nextActive || nextRoleSlug !== existing.role)) {
    return { ok: false, error: "امکان غیرفعال کردن یا تغییر نقش حساب کاربری خودتان وجود ندارد." };
  }
  if (
    existingRole.permissions.isSuperAdmin &&
    existing.is_active &&
    (!targetRole.permissions.isSuperAdmin || !nextActive)
  ) {
    if (countActiveSuperAdmins(db) <= 1) {
      return { ok: false, error: "حداقل یک مدیر ارشد فعال باید در سامانه باقی بماند." };
    }
  }
  if (input.newPassword && input.newPassword.length < 8) {
    return { ok: false, error: "رمز عبور جدید باید حداقل ۸ کاراکتر باشد." };
  }

  if (input.newPassword) {
    db.prepare(
      "UPDATE admin_users SET display_name = ?, role = ?, is_active = ?, password_hash = ? WHERE id = ?",
    ).run(nextName, targetRole.slug, nextActive, hashPassword(input.newPassword), id);
  } else {
    db.prepare(
      "UPDATE admin_users SET display_name = ?, role = ?, is_active = ? WHERE id = ?",
    ).run(nextName, targetRole.slug, nextActive, id);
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
      role: targetRole.slug,
      roleName: targetRole.name,
      isActive: Boolean(nextActive),
      createdAt: existing.created_at,
    },
  };
}

export function deleteAdminUser(
  id: string,
  actor: AdminUser,
): { ok: true } | { ok: false; error: string } {
  if (id === actor.id) {
    return { ok: false, error: "امکان حذف حساب کاربری فعال خودتان وجود ندارد." };
  }
  const db = getDb();
  const existing = db
    .prepare("SELECT role, is_active FROM admin_users WHERE id = ? LIMIT 1")
    .get(id) as { role: string; is_active: number } | undefined;
  if (!existing) return { ok: false, error: "کاربر یافت نشد." };

  const existingRole = resolveRole(existing.role);
  if (!actor.permissions.isSuperAdmin && existingRole.permissions.isSuperAdmin) {
    return { ok: false, error: "حذف مدیر کل فقط توسط مدیر ارشد سامانه مجاز است." };
  }
  if (existingRole.permissions.isSuperAdmin && existing.is_active) {
    if (countActiveSuperAdmins(db) <= 1) {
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
