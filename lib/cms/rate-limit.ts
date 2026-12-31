import { getDb, withTransaction } from "./db";

let writeCounter = 0;

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const raw = fwd || req.headers.get("x-real-ip")?.trim() || "local";
  return raw.slice(0, 64);
}

function maybePrune(db: ReturnType<typeof getDb>, now: number, force = false) {
  writeCounter++;
  if (force || writeCounter % 50 === 0) {
    db.prepare("DELETE FROM rate_limits WHERE reset_at <= ?").run(now);
  }
}

export function checkRateLimit(
  key: string,
  max: number,
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const db = getDb();
  const now = Date.now();
  const row = db
    .prepare("SELECT count, reset_at FROM rate_limits WHERE key = ? LIMIT 1")
    .get(key) as { count: number; reset_at: number } | undefined;

  if (!row || row.reset_at <= now) {
    return { allowed: true };
  }
  if (row.count >= max) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((row.reset_at - now) / 1000)),
    };
  }
  return { allowed: true };
}

export function recordRateLimitHit(key: string, windowMs: number): void {
  const db = getDb();
  const now = Date.now();
  withTransaction(db, () => {
    maybePrune(db, now);
    const row = db
      .prepare("SELECT count, reset_at FROM rate_limits WHERE key = ? LIMIT 1")
      .get(key) as { count: number; reset_at: number } | undefined;
    if (!row || row.reset_at <= now) {
      db.prepare(
        `INSERT INTO rate_limits (key, count, reset_at)
         VALUES (?, 1, ?)
         ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at`,
      ).run(key, now + windowMs);
    } else {
      db.prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ?").run(key);
    }
  });
}

export function consumeRateLimit(
  key: string,
  max: number,
  windowMs: number,
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const db = getDb();
  const now = Date.now();
  return withTransaction(db, () => {
    maybePrune(db, now);
    const row = db
      .prepare("SELECT count, reset_at FROM rate_limits WHERE key = ? LIMIT 1")
      .get(key) as { count: number; reset_at: number } | undefined;
    if (!row || row.reset_at <= now) {
      db.prepare(
        `INSERT INTO rate_limits (key, count, reset_at)
         VALUES (?, 1, ?)
         ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at`,
      ).run(key, now + windowMs);
      return { allowed: true } as const;
    }
    if (row.count >= max) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((row.reset_at - now) / 1000)),
      } as const;
    }
    db.prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ?").run(key);
    return { allowed: true } as const;
  });
}

export function clearRateLimit(key: string): void {
  const db = getDb();
  db.prepare("DELETE FROM rate_limits WHERE key = ?").run(key);
}
