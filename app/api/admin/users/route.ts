import { NextResponse } from "next/server";
import {
  canManageUsersPerm,
  createAdminUser,
  forbiddenResponse,
  listAdminUsers,
  requireAdmin,
  verifySameOrigin,
} from "@/lib/cms/auth";
import { getClientIp } from "@/lib/cms/rate-limit";
import { logAudit } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canManageUsersPerm(auth.user.permissions)) return forbiddenResponse();

  return NextResponse.json({ data: listAdminUsers() });
}

export async function POST(req: Request) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canManageUsersPerm(auth.user.permissions)) return forbiddenResponse();

  let body: {
    username?: string;
    password?: string;
    displayName?: string;
    role?: string;
  };
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "ساختار JSON نامعتبر است." }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "ساختار JSON نامعتبر است." }, { status: 400 });
  }

  try {
    const res = createAdminUser(
      {
        username: String(body.username ?? ""),
        password: String(body.password ?? ""),
        displayName: String(body.displayName ?? ""),
        role: String(body.role ?? "viewer"),
      },
      auth.user,
    );
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });

    logAudit({
      user: auth.user,
      action: "USER_CREATE",
      entityType: "user",
      entityId: res.user.id,
      summary: `ایجاد کاربر «${res.user.username}» با نقش «${res.user.roleName}» (${res.user.role})`,
      ip: getClientIp(req),
    });
    return NextResponse.json({ ok: true, data: res.user }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "خطا در ایجاد کاربر." }, { status: 500 });
  }
}
