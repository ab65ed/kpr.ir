import { NextResponse } from "next/server";
import {
  canManageRolesPerm,
  canManageUsersPerm,
  createRole,
  forbiddenResponse,
  listRoles,
  requireAdmin,
} from "@/lib/cms/auth";
import { logAudit } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canManageRolesPerm(auth.user.permissions) && !canManageUsersPerm(auth.user.permissions)) {
    return forbiddenResponse();
  }
  return NextResponse.json({ data: listRoles() });
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canManageRolesPerm(auth.user.permissions)) {
    return forbiddenResponse("تعریف نقش‌های جدید فقط با مجوز مدیریت نقش‌ها امکان‌پذیر است.");
  }

  try {
    const body = (await req.json()) as {
      slug?: string;
      name?: string;
      description?: string;
      permissions?: unknown;
    };
    const res = createRole(
      {
        slug: String(body.slug ?? ""),
        name: String(body.name ?? ""),
        description: body.description !== undefined ? String(body.description) : "",
        permissions: body.permissions ?? {},
      },
      auth.user,
    );
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });

    logAudit({
      user: auth.user,
      action: "ROLE_CREATE",
      entityType: "role",
      entityId: res.role.slug,
      summary: `تعریف نقش جدید «${res.role.name}» (${res.role.slug})`,
    });
    return NextResponse.json({ ok: true, data: res.role }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "خطا در تعریف نقش جدید." }, { status: 500 });
  }
}
