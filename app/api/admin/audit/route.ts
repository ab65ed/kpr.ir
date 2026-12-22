import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { listAuditLogs } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action") ?? undefined;
  const limit = Number(searchParams.get("limit") ?? 150);
  return NextResponse.json({ data: listAuditLogs({ action, limit }) });
}
