import { NextResponse } from "next/server";
import {
  authenticateUser,
  createSession,
  SESSION_COOKIE,
  secureCookieOptions,
} from "@/lib/cms/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_USER_ATTEMPTS = 5;
const MAX_IP_ATTEMPTS = 20;
const WINDOW_MS = 15 * 60 * 1000;
// shortcut: in-memory login limiter (single Node process), move to Redis/KV when scaling horizontally
const userAttempts = new Map<string, { count: number; resetAt: number }>();
const ipAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || req.headers.get("x-real-ip")?.trim() || "local";
}

function pruneExpired(map: Map<string, { count: number; resetAt: number }>, now: number) {
  if (map.size <= 500) return;
  for (const [k, v] of map) {
    if (v.resetAt <= now) map.delete(k);
  }
}

function checkBucket(
  map: Map<string, { count: number; resetAt: number }>,
  key: string,
  max: number,
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();
  pruneExpired(map, now);
  const entry = map.get(key);
  if (!entry || entry.resetAt <= now) return { allowed: true };
  if (entry.count >= max) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true };
}

function recordBucketFailure(map: Map<string, { count: number; resetAt: number }>, key: string) {
  const now = Date.now();
  const entry = map.get(key);
  if (!entry || entry.resetAt <= now) {
    map.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    map.set(key, { count: entry.count + 1, resetAt: entry.resetAt });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { username?: string; password?: string };
    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");

    if (!username || !password) {
      return NextResponse.json(
        { error: "نام کاربری و رمز عبور الزامی است." },
        { status: 400 },
      );
    }

    const ip = getClientIp(req);
    const userKey = `${ip}:${username.toLowerCase()}`;
    const ipGate = checkBucket(ipAttempts, ip, MAX_IP_ATTEMPTS);
    const userGate = checkBucket(userAttempts, userKey, MAX_USER_ATTEMPTS);
    if (!ipGate.allowed || !userGate.allowed) {
      const retryAfter = !ipGate.allowed
        ? ipGate.retryAfterSec
        : !userGate.allowed
          ? userGate.retryAfterSec
          : 60;
      return NextResponse.json(
        { error: "تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } },
      );
    }

    const user = authenticateUser(username, password);
    if (!user) {
      recordBucketFailure(userAttempts, userKey);
      recordBucketFailure(ipAttempts, ip);
      return NextResponse.json(
        { error: "نام کاربری یا رمز عبور نادرست است." },
        { status: 401 },
      );
    }

    userAttempts.delete(userKey);
    const { token, expiresAt } = createSession(user.id);
    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(SESSION_COOKIE, token, secureCookieOptions(expiresAt));
    return res;
  } catch {
    return NextResponse.json({ error: "خطا در ورود به سامانه." }, { status: 500 });
  }
}
