import { NextResponse } from "next/server";
import {
  authenticateUser,
  createSession,
  SESSION_COOKIE,
  secureCookieOptions,
  verifySameOrigin,
} from "@/lib/cms/auth";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  recordRateLimitHit,
} from "@/lib/cms/rate-limit";
import { logAudit } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IP_USER_ATTEMPTS = 5;
const MAX_USER_ATTEMPTS = 15;
const MAX_IP_ATTEMPTS = 20;
const WINDOW_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  try {
    let body: { username?: string; password?: string };
    try {
      const parsed = await req.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json({ error: "ساختار JSON نامعتبر است." }, { status: 400 });
      }
      body = parsed as typeof body;
    } catch {
      return NextResponse.json({ error: "ساختار JSON نامعتبر است." }, { status: 400 });
    }

    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");

    if (!username || !password) {
      return NextResponse.json(
        { error: "نام کاربری و رمز عبور الزامی است." },
        { status: 400 },
      );
    }

    const ip = getClientIp(req);
    const lowerUser = username.toLowerCase();
    const ipUserKey = `login:ip_user:${ip}:${lowerUser}`;
    const userKey = `login:user:${lowerUser}`;
    const ipKey = `login:ip:${ip}`;

    const ipGate = checkRateLimit(ipKey, MAX_IP_ATTEMPTS);
    const userGate = checkRateLimit(userKey, MAX_USER_ATTEMPTS);
    const ipUserGate = checkRateLimit(ipUserKey, MAX_IP_USER_ATTEMPTS);

    if (!ipGate.allowed || !userGate.allowed || !ipUserGate.allowed) {
      const retryAfter = Math.max(
        !ipGate.allowed ? ipGate.retryAfterSec : 0,
        !userGate.allowed ? userGate.retryAfterSec : 0,
        !ipUserGate.allowed ? ipUserGate.retryAfterSec : 0,
        60,
      );
      return NextResponse.json(
        { error: "تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } },
      );
    }

    const user = authenticateUser(username, password);
    if (!user) {
      recordRateLimitHit(ipUserKey, WINDOW_MS);
      recordRateLimitHit(userKey, WINDOW_MS);
      recordRateLimitHit(ipKey, WINDOW_MS);
      logAudit({
        user: null,
        action: "AUTH_LOGIN_FAILED",
        entityType: "auth",
        entityId: lowerUser.slice(0, 64),
        summary: `تلاش ناموفق ورود برای نام کاربری «${lowerUser.slice(0, 64)}»`,
        ip,
      });
      return NextResponse.json(
        { error: "نام کاربری یا رمز عبور نادرست است." },
        { status: 401 },
      );
    }

    clearRateLimit(ipUserKey);
    clearRateLimit(userKey);
    const { token, expiresAt } = createSession(user.id);
    logAudit({
      user,
      action: "AUTH_LOGIN_SUCCESS",
      entityType: "auth",
      entityId: user.id,
      summary: `ورود موفق «${user.username}» به پنل مدیریت`,
      ip,
    });
    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(SESSION_COOKIE, token, secureCookieOptions(expiresAt));
    return res;
  } catch {
    return NextResponse.json({ error: "خطا در ورود به سامانه." }, { status: 500 });
  }
}
