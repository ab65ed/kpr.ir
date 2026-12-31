import { NextResponse } from "next/server";
import { allowedSubmissionTypes, requireAdmin } from "@/lib/cms/auth";
import { getOverviewCounts, listSubmissions } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const allowedTypes = allowedSubmissionTypes(auth.user.role);
  const counts = getOverviewCounts(allowedTypes);
  const recentSubmissions = listSubmissions({ allowedTypes, limit: 8 });
  return NextResponse.json({ ...counts, recentSubmissions });
}
