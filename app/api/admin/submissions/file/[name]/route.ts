import { NextResponse } from "next/server";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import {
  canViewSubmissionType,
  forbiddenResponse,
  isSuperAdmin,
  requireAdmin,
} from "@/lib/cms/auth";
import { PRIVATE_UPLOADS_DIR } from "@/lib/cms/db";
import { getClientIp } from "@/lib/cms/rate-limit";
import { findSubmissionByAttachment, logAudit } from "@/lib/cms/repo";
import { getUploadMime } from "@/lib/cms/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { name } = await params;
  const safeName = path.basename(name);
  if (!safeName || safeName !== name || safeName.includes("..")) {
    return NextResponse.json({ error: "نام فایل نامعتبر است." }, { status: 400 });
  }

  const submission = findSubmissionByAttachment(safeName);
  if (submission) {
    if (!canViewSubmissionType(auth.user.permissions, submission.formType)) {
      return forbiddenResponse("دسترسی به پیوست این نوع فرم برای نقش شما مجاز نیست.");
    }
  } else if (!isSuperAdmin(auth.user.permissions)) {
    return forbiddenResponse();
  }

  const full = path.join(PRIVATE_UPLOADS_DIR, safeName);
  if (!existsSync(full)) {
    return NextResponse.json({ error: "فایل یافت نشد." }, { status: 404 });
  }

  const bytes = await readFile(full);
  const mime = getUploadMime(safeName);
  const isInlineSafe =
    mime === "application/pdf" ||
    mime === "image/jpeg" ||
    mime === "image/png" ||
    mime === "image/webp" ||
    mime === "image/gif";

  logAudit({
    user: auth.user,
    action: "SUBMISSION_FILE_DOWNLOAD",
    entityType: "submission",
    entityId: submission?.id ?? safeName,
    summary: `دانلود پیوست خصوصی «${safeName}»`,
    ip: getClientIp(req),
  });

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Content-Disposition": `${isInlineSafe ? "inline" : "attachment"}; filename="${safeName}"`,
    },
  });
}
