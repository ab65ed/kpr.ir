import { NextResponse } from "next/server";
import { canViewAudit, forbiddenResponse, requireAdmin } from "@/lib/cms/auth";
import { countAuditLogs, listAuditLogs } from "@/lib/cms/repo";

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
  const rawLimit = Number(searchParams.get("limit") ?? 50);
  const rawOffset = Number(searchParams.get("offset") ?? 0);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 300) : 50;
  const offset = Number.isFinite(rawOffset) ? Math.max(Math.trunc(rawOffset), 0) : 0;

  const data = listAuditLogs({ action, limit, offset });
  const total = countAuditLogs({ action });

  return NextResponse.json({
    data,
    total,
    limit,
    offset,
    hasMore: offset + data.length < total,
  });
}
