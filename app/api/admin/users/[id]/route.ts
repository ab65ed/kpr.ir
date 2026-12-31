import { NextResponse } from "next/server";
import {
  canManageUsersPerm,
  deleteAdminUser,
  forbiddenResponse,
  requireAdmin,
  updateAdminUser,
  verifySameOrigin,
} from "@/lib/cms/auth";
import { getClientIp } from "@/lib/cms/rate-limit";
import { logAudit } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canManageUsersPerm(auth.user.permissions)) return forbiddenResponse();

  let body: {
    displayName?: string;
    role?: string;
    isActive?: boolean;
    newPassword?: string;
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

  const { id } = await params;
  try {
    const res = updateAdminUser(
      id,
      {
        displayName: body.displayName,
        role: body.role,
        isActive: body.isActive,
        newPassword: body.newPassword,
      },
      auth.user,
    );
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });

    const pwdFlag = body.newPassword ? " · تغییر رمز عبور" : "";
    logAudit({
      user: auth.user,
      action: "USER_UPDATE",
      entityType: "user",
      entityId: res.user.id,
      summary: `ویرایش کاربر «${res.user.username}» (${res.user.roleName} · ${res.user.isActive ? "فعال" : "غیرفعال"}${pwdFlag})`,
      ip: getClientIp(req),
    });
    return NextResponse.json({ ok: true, data: res.user });
  } catch {
    return NextResponse.json({ error: "خطا در ویرایش کاربر." }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canManageUsersPerm(auth.user.permissions)) return forbiddenResponse();

  const { id } = await params;
  const res = deleteAdminUser(id, auth.user);
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });

  logAudit({
    user: auth.user,
    action: "USER_DELETE",
    entityType: "user",
    entityId: id,
    summary: `حذف کاربر با شناسه ${id}`,
    ip: getClientIp(req),
  });
  return NextResponse.json({ ok: true });
}
