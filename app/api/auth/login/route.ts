import { NextResponse } from "next/server";
import {
  authenticateUser,
  createSession,
  SESSION_COOKIE,
  secureCookieOptions,
} from "@/lib/cms/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
// shortcut: in-memory login limiter (single Node process), move to Redis/KV when scaling horizontally
const attempts = new Map<string, { count: number; resetAt: number }>();

function getClientKey(req: Request, username: string): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = fwd || req.headers.get("x-real-ip")?.trim() || "local";
  return `${ip}:${username.toLowerCase()}`;
}

function checkRateLimit(key: string): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();
  if (attempts.size > 500) {
    for (const [k, v] of attempts) {
      if (v.resetAt <= now) attempts.delete(k);
    }
  }
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) return { allowed: true };
  if (entry.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true };
}

function recordFailure(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    attempts.set(key, { count: entry.count + 1, resetAt: entry.resetAt });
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

    const key = getClientKey(req, username);
    const gate = checkRateLimit(key);
    if (!gate.allowed) {
      return NextResponse.json(
        { error: "تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید." },
        { status: 429, headers: { "Retry-After": String(gate.retryAfterSec) } },
      );
    }

    const user = authenticateUser(username, password);
    if (!user) {
      recordFailure(key);
      return NextResponse.json(
        { error: "نام کاربری یا رمز عبور نادرست است." },
        { status: 401 },
      );
    }

    attempts.delete(key);
    const { token, expiresAt } = createSession(user.id);
    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(SESSION_COOKIE, token, secureCookieOptions(expiresAt));
    return res;
  } catch {
    return NextResponse.json({ error: "خطا در ورود به سامانه." }, { status: 500 });
  }
}
