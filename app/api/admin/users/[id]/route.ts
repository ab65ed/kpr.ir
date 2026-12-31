import { NextResponse } from "next/server";
import {
  canManageUsersPerm,
  deleteAdminUser,
  forbiddenResponse,
  requireAdmin,
  updateAdminUser,
} from "@/lib/cms/auth";
import { logAudit } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canManageUsersPerm(auth.user.permissions)) return forbiddenResponse();

  const { id } = await params;
  try {
    const body = (await req.json()) as {
      displayName?: string;
      role?: string;
      isActive?: boolean;
      newPassword?: string;
    };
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

    logAudit({
      user: auth.user,
      action: "USER_UPDATE",
      entityType: "user",
      entityId: res.user.id,
      summary: `ویرایش کاربر «${res.user.username}» (${res.user.roleName} · ${res.user.isActive ? "فعال" : "غیرفعال"})`,
    });
    return NextResponse.json({ ok: true, data: res.user });
  } catch {
    return NextResponse.json({ error: "خطا در ویرایش کاربر." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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
  });
  return NextResponse.json({ ok: true });
}
