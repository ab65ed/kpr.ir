import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  changeAdminPassword,
  requireAdmin,
  SESSION_COOKIE,
  verifySameOrigin,
} from "@/lib/cms/auth";
import { consumeRateLimit, getClientIp } from "@/lib/cms/rate-limit";
import { logAudit } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const gate = consumeRateLimit(`pwd:${auth.user.id}`, 5, 15 * 60 * 1000);
  if (!gate.allowed) {
    return NextResponse.json(
      { error: "تعداد تلاش‌های تغییر رمز عبور بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید." },
      { status: 429, headers: { "Retry-After": String(gate.retryAfterSec) } },
    );
  }

  let body: { currentPassword?: string; newPassword?: string };
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "ساختار JSON نامعتبر است." }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "ساختار JSON نامعتبر است." }, { status: 400 });
  }

  const currentPassword = String(body.currentPassword ?? "");
  const newPassword = String(body.newPassword ?? "");
  const store = await cookies();
  const currentToken = store.get(SESSION_COOKIE)?.value;

  const result = changeAdminPassword(auth.user.id, currentPassword, newPassword, currentToken);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  logAudit({
    user: auth.user,
    action: "AUTH_PASSWORD_CHANGE",
    entityType: "auth",
    entityId: auth.user.id,
    summary: `تغییر رمز عبور «${auth.user.username}» و ابطال سایر نشست‌های فعال`,
    ip: getClientIp(req),
  });
  return NextResponse.json({ ok: true });
}
