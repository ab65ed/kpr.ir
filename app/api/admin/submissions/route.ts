import { NextResponse } from "next/server";
import {
  allowedSubmissionTypesFor,
  canViewSubmissionType,
  forbiddenResponse,
  requireAdmin,
} from "@/lib/cms/auth";
import { countSubmissions, listSubmissions } from "@/lib/cms/repo";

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

  const status = searchParams.get("status") ?? undefined;
  const rawLimit = Number(searchParams.get("limit") ?? 50);
  const rawOffset = Number(searchParams.get("offset") ?? 0);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 300) : 50;
  const offset = Number.isFinite(rawOffset) ? Math.max(Math.trunc(rawOffset), 0) : 0;

  const data = listSubmissions({ formType, allowedTypes, status, limit, offset });
  const total = countSubmissions({ formType, allowedTypes, status });

  return NextResponse.json({
    data,
    total,
    limit,
    offset,
    hasMore: offset + data.length < total,
  });
}
