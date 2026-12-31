import { NextResponse } from "next/server";
import {
  allowedSubmissionTypes,
  canAccessSubmissionType,
  forbiddenResponse,
  requireAdmin,
} from "@/lib/cms/auth";
import { listSubmissions } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const formType = searchParams.get("formType") || undefined;
  if (formType && !canAccessSubmissionType(auth.user.role, formType)) {
    return forbiddenResponse("دسترسی به این نوع فرم برای نقش شما مجاز نیست.");
  }

  const data = listSubmissions({
    formType,
    allowedTypes: allowedSubmissionTypes(auth.user.role),
    status: searchParams.get("status") ?? undefined,
    limit: 200,
  });
  return NextResponse.json({ data });
}
