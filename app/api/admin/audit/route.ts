import { NextResponse } from "next/server";
import { canViewAudit, forbiddenResponse, requireAdmin } from "@/lib/cms/auth";
import { listAuditLogs } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canViewAudit(auth.user.permissions)) {
    return forbiddenResponse("شما مجوز مشاهده گزارش ممیزی را ندارید.");
  }

  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action") ?? undefined;
  const limit = Number(searchParams.get("limit") ?? 150);
  return NextResponse.json({ data: listAuditLogs({ action, limit }) });
}
