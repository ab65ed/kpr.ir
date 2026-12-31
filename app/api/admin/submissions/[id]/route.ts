import { NextResponse } from "next/server";
import {
  canEditSubmissionType,
  forbiddenResponse,
  requireAdmin,
} from "@/lib/cms/auth";
import {
  deleteSubmission,
  getSubmissionById,
  logAudit,
  updateSubmissionStatus,
} from "@/lib/cms/repo";
import { deletePrivateSubmissionFile } from "@/lib/cms/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;
  const existing = getSubmissionById(id);
  if (!existing) {
    return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });
  }
  if (!canEditSubmissionType(auth.user.role, existing.formType)) {
    return forbiddenResponse();
  }

  const body = (await req.json()) as { status?: string };
  const nextStatus = String(body.status ?? "");
  const ok = updateSubmissionStatus(id, nextStatus);
  if (!ok) return NextResponse.json({ error: "وضعیت یا شناسه نامعتبر است." }, { status: 400 });
  logAudit({
    user: auth.user,
    action: "SUBMISSION_STATUS",
    entityType: "submission",
    entityId: id,
    summary: `تغییر وضعیت فرم ارسالی ${id} به ${nextStatus}`,
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;
  const existing = getSubmissionById(id);
  if (!existing) {
    return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });
  }
  if (!canEditSubmissionType(auth.user.role, existing.formType)) {
    return forbiddenResponse();
  }

  const ok = deleteSubmission(id);
  if (!ok) return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });

  // Clean up any private attachment files linked to this submission
  const fileUrls = new Set<string>();
  if (existing.attachmentPath) fileUrls.add(existing.attachmentPath);
  const attachMap = existing.payload?.attachments;
  if (attachMap && typeof attachMap === "object") {
    for (const v of Object.values(attachMap as Record<string, unknown>)) {
      if (typeof v === "string" && v) fileUrls.add(v);
    }
  }
  for (const url of fileUrls) {
    await deletePrivateSubmissionFile(url).catch(() => {});
  }

  logAudit({
    user: auth.user,
    action: "SUBMISSION_DELETE",
    entityType: "submission",
    entityId: id,
    summary: `حذف فرم ارسالی ${id}`,
  });
  return NextResponse.json({ ok: true });
}
