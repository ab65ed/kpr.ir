import { NextResponse } from "next/server";
import {
  canManageUsersPerm,
  createAdminUser,
  forbiddenResponse,
  listAdminUsers,
  requireAdmin,
} from "@/lib/cms/auth";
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
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canManageUsersPerm(auth.user.permissions)) return forbiddenResponse();

  try {
    const body = (await req.json()) as {
      username?: string;
      password?: string;
      displayName?: string;
      role?: string;
    };
    const res = createAdminUser(
      {
        username: String(body.username ?? ""),
        password: String(body.password ?? ""),
        displayName: String(body.displayName ?? ""),
        role: String(body.role ?? "editor"),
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
    });
    return NextResponse.json({ ok: true, data: res.user }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "خطا در ایجاد کاربر." }, { status: 500 });
  }
}
