import { NextResponse } from "next/server";
import {
  canManageRolesPerm,
  deleteRole,
  forbiddenResponse,
  getRoleBySlug,
  requireAdmin,
  updateRole,
} from "@/lib/cms/auth";
import { logAudit } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canManageRolesPerm(auth.user.permissions)) return forbiddenResponse();

  const { slug } = await params;
  const role = getRoleBySlug(slug);
  if (!role) return NextResponse.json({ error: "نقش یافت نشد." }, { status: 404 });
  return NextResponse.json({ data: role });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canManageRolesPerm(auth.user.permissions)) return forbiddenResponse();

  const { slug } = await params;
  try {
    const body = (await req.json()) as {
      name?: string;
      description?: string;
      permissions?: unknown;
      resetToDefault?: boolean;
    };
    const res = updateRole(
      slug,
      {
        name: body.name,
        description: body.description,
        permissions: body.permissions,
        resetToDefault: body.resetToDefault,
      },
      auth.user,
    );
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });

    logAudit({
      user: auth.user,
      action: "ROLE_UPDATE",
      entityType: "role",
      entityId: res.role.slug,
      summary: body.resetToDefault
        ? `بازنشانی دسترسی‌های نقش «${res.role.name}» (${res.role.slug}) به پیش‌فرض`
        : `به‌روزرسانی سطوح دسترسی نقش «${res.role.name}» (${res.role.slug})`,
    });
    return NextResponse.json({ ok: true, data: res.role });
  } catch {
    return NextResponse.json({ error: "خطا در ویرایش نقش." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canManageRolesPerm(auth.user.permissions)) return forbiddenResponse();

  const { slug } = await params;
  const res = deleteRole(slug);
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });

  logAudit({
    user: auth.user,
    action: "ROLE_DELETE",
    entityType: "role",
    entityId: slug,
    summary: `حذف نقش «${res.deletedName}» (${slug})`,
  });
  return NextResponse.json({ ok: true });
}
