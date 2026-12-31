import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  destroySession,
  getCurrentAdmin,
  SESSION_COOKIE,
  verifySameOrigin,
} from "@/lib/cms/auth";
import { getClientIp } from "@/lib/cms/rate-limit";
import { logAudit } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const user = await getCurrentAdmin();
  const store = await cookies();
  destroySession(store.get(SESSION_COOKIE)?.value);

  if (user) {
    logAudit({
      user,
      action: "AUTH_LOGOUT",
      entityType: "auth",
      entityId: user.id,
      summary: `خروج «${user.username}» از پنل مدیریت`,
      ip: getClientIp(req),
    });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
