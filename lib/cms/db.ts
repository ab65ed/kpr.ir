import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { SYSTEM_ROLE_SEEDS } from "./permissions";

export const DATA_DIR = process.env.KPRC_DATA_DIR
  ? path.resolve(process.env.KPRC_DATA_DIR)
  : path.join(process.cwd(), "data");
export const DB_PATH = path.join(DATA_DIR, "kprc-cms.sqlite");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
export const PRIVATE_UPLOADS_DIR = path.join(DATA_DIR, "private-uploads");
export const BOOTSTRAP_FILE_PATH = path.join(DATA_DIR, ".admin-bootstrap.txt");

let cachedDb: DatabaseSync | null = null;

export function withTransaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const res = fn();
    db.exec("COMMIT");
    return res;
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore rollback errors after failed statement
    }
    throw err;
  }
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS admin_roles (
      slug TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      is_system INTEGER NOT NULL DEFAULT 0,
      permissions_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS content_items (
      id TEXT PRIMARY KEY,
      collection TEXT NOT NULL,
      slug TEXT,
      title TEXT NOT NULL,
      subtitle TEXT,
      summary TEXT,
      body_json TEXT NOT NULL DEFAULT '{}',
      image TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      priority INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0,
      views_count INTEGER NOT NULL DEFAULT 0,
      lang TEXT NOT NULL DEFAULT 'fa',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_content_col_status_prio
      ON content_items(collection, status, priority, created_at DESC);

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS form_submissions (
      id TEXT PRIMARY KEY,
      form_type TEXT NOT NULL,
      full_name TEXT,
      email TEXT,
      phone TEXT,
      payload_json TEXT NOT NULL,
      attachment_path TEXT,
      status TEXT NOT NULL DEFAULT 'NEW',
      tracking_code TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_submissions_type_date
      ON form_submissions(form_type, created_at DESC);

    CREATE TABLE IF NOT EXISTS submission_attachments (
      filename TEXT PRIMARY KEY,
      submission_id TEXT NOT NULL,
      form_type TEXT NOT NULL,
      field_name TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (submission_id) REFERENCES form_submissions(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sub_att_submission_id
      ON submission_attachments(submission_id);

    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uploads (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL UNIQUE,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      username TEXT,
      display_name TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      summary TEXT NOT NULL,
      ip TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_audit_created_at
      ON audit_logs(created_at DESC);
  `);

  // Idempotent column migrations for existing databases
  const contentCols = db.prepare("PRAGMA table_info(content_items)").all() as { name: string }[];
  if (!contentCols.some((c) => c.name === "deleted_at")) {
    db.exec("ALTER TABLE content_items ADD COLUMN deleted_at TEXT");
  }
  const userCols = db.prepare("PRAGMA table_info(admin_users)").all() as { name: string }[];
  if (!userCols.some((c) => c.name === "is_active")) {
    db.exec("ALTER TABLE admin_users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1");
  }
  const auditCols = db.prepare("PRAGMA table_info(audit_logs)").all() as { name: string }[];
  if (!auditCols.some((c) => c.name === "ip")) {
    db.exec("ALTER TABLE audit_logs ADD COLUMN ip TEXT");
  }
}

function ensureSystemRoles(db: DatabaseSync) {
  const ts = new Date().toISOString();
  const stmt = db.prepare(
    `INSERT OR IGNORE INTO admin_roles
     (slug, name, description, is_system, permissions_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const r of SYSTEM_ROLE_SEEDS) {
    stmt.run(
      r.slug,
      r.name,
      r.description,
      r.isSystem ? 1 : 0,
      JSON.stringify(r.permissions),
      ts,
      ts,
    );
  }
}

function ensureBootstrapAdmin(db: DatabaseSync) {
  const row = db.prepare("SELECT COUNT(*) AS cnt FROM admin_users").get() as { cnt: number };
  if (row.cnt > 0) return;

  const username = (process.env.KPRC_ADMIN_USER || "admin").trim().toLowerCase();
  const rawEnvPass = process.env.KPRC_ADMIN_PASSWORD?.trim();
  let envPassValid = false;
  if (rawEnvPass !== undefined && rawEnvPass.length > 0) {
    if (rawEnvPass.length >= 8 && rawEnvPass.length <= 128) {
      envPassValid = true;
    } else {
      console.warn(
        "[KPRC_AUTH_WARN] KPRC_ADMIN_PASSWORD must be between 8 and 128 characters. Falling back to a generated secure password.",
      );
    }
  }
  const password = envPassValid ? rawEnvPass! : crypto.randomBytes(12).toString("base64url");
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  const ts = new Date().toISOString();

  db.prepare(
    `INSERT INTO admin_users (id, username, password_hash, display_name, role, is_active, created_at)
     VALUES (?, ?, ?, ?, 'admin', 1, ?)`,
  ).run("admin-primary", username, `${salt}:${derived}`, "مدیر سامانه پتروپالایش کنگان", ts);

  if (!envPassValid) {
    writeFileSync(
      BOOTSTRAP_FILE_PATH,
      `KPRC Admin Bootstrap Credentials\nUsername: ${username}\nPassword: ${password}\nGeneratedAt: ${ts}\nDelete this file after changing password in /admin.\n`,
      { encoding: "utf8", mode: 0o600 },
    );
  }
}

export function getDb(): DatabaseSync {
  if (cachedDb) return cachedDb;
  mkdirSync(DATA_DIR, { recursive: true });
  mkdirSync(UPLOADS_DIR, { recursive: true });
  mkdirSync(PRIVATE_UPLOADS_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  initSchema(db);
  ensureSystemRoles(db);
  ensureBootstrapAdmin(db);
  cachedDb = db;
  return db;
}
