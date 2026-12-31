import { NextResponse } from "next/server";
import {
  canManageRolesPerm,
  canManageUsersPerm,
  createRole,
  exceedsActorPermissions,
  forbiddenResponse,
  listRoles,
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
  if (!canManageRolesPerm(auth.user.permissions) && !canManageUsersPerm(auth.user.permissions)) {
    return forbiddenResponse();
  }
  const data = listRoles().map((role) => ({
    ...role,
    assignable: !exceedsActorPermissions(auth.user.permissions, role.permissions),
  }));
  return NextResponse.json({ data });
}

export async function POST(req: Request) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canManageRolesPerm(auth.user.permissions)) {
    return forbiddenResponse("تعریف نقش‌های جدید فقط با مجوز مدیریت نقش‌ها امکان‌پذیر است.");
  }

  let body: {
    slug?: string;
    name?: string;
    description?: string;
    permissions?: unknown;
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
      ip: getClientIp(req),
    });
    return NextResponse.json({ ok: true, data: res.role }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "خطا در تعریف نقش جدید." }, { status: 500 });
  }
}
