import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { listSubmissions } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const data = listSubmissions({
    formType: searchParams.get("formType") ?? undefined,
    status: searchParams.get("status") ?? undefined,
    limit: 200,
  });
  return NextResponse.json({ data });
}
