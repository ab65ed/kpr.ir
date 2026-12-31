import { NextResponse } from "next/server";
import {
  allowedSubmissionTypesFor,
  canViewSubmissionType,
  forbiddenResponse,
  requireAdmin,
} from "@/lib/cms/auth";
import { listSubmissions } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const allowedTypes = allowedSubmissionTypesFor(auth.user.permissions);
  if (allowedTypes.length === 0) {
    return forbiddenResponse("شما مجوز مشاهده فرم‌های ارسالی را ندارید.");
  }

  const { searchParams } = new URL(req.url);
  const formType = searchParams.get("formType") || undefined;
  if (formType && !canViewSubmissionType(auth.user.permissions, formType)) {
    return forbiddenResponse("دسترسی به این نوع فرم برای نقش شما مجاز نیست.");
  }

  const data = listSubmissions({
    formType,
    allowedTypes,
    status: searchParams.get("status") ?? undefined,
    limit: 200,
  });
  return NextResponse.json({ data });
}
