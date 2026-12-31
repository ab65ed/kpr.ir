import { NextResponse } from "next/server";
import {
  canManageSubmissionType,
  forbiddenResponse,
  requireAdmin,
  verifySameOrigin,
} from "@/lib/cms/auth";
import { getClientIp } from "@/lib/cms/rate-limit";
import {
  deleteSubmission,
  getSubmissionById,
  listSubmissionAttachments,
  logAudit,
  updateSubmissionStatus,
} from "@/lib/cms/repo";
import {
  PRIVATE_SUBMISSION_FILE_PREFIX,
  deletePrivateSubmissionFile,
} from "@/lib/cms/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;
  const existing = getSubmissionById(id);
  if (!existing) {
    return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });
  }
  if (!canManageSubmissionType(auth.user.permissions, existing.formType)) {
    return forbiddenResponse();
  }

  let body: { status?: string };
  try {
    body = (await req.json()) as { status?: string };
  } catch {
    return NextResponse.json({ error: "ساختار JSON نامعتبر است." }, { status: 400 });
  }
  const nextStatus = String(body?.status ?? "");
  const ok = updateSubmissionStatus(id, nextStatus);
  if (!ok) return NextResponse.json({ error: "وضعیت یا شناسه نامعتبر است." }, { status: 400 });
  logAudit({
    user: auth.user,
    action: "SUBMISSION_STATUS",
    entityType: "submission",
    entityId: id,
    summary: `تغییر وضعیت فرم ارسالی ${id} به ${nextStatus}`,
    ip: getClientIp(req),
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;
  const existing = getSubmissionById(id);
  if (!existing) {
    return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });
  }
  if (!canManageSubmissionType(auth.user.permissions, existing.formType)) {
    return forbiddenResponse();
  }

  // Gather ONLY verified owned filenames from submission_attachments (never untrusted payload URLs)
  const ownedFiles = new Set<string>();
  for (const att of listSubmissionAttachments(id)) {
    ownedFiles.add(att.filename);
  }
  if (
    ownedFiles.size === 0 &&
    existing.attachmentPath &&
    existing.attachmentPath.startsWith(PRIVATE_SUBMISSION_FILE_PREFIX)
  ) {
    ownedFiles.add(existing.attachmentPath);
  }

  const ok = deleteSubmission(id);
  if (!ok) return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });

  for (const fileRef of ownedFiles) {
    await deletePrivateSubmissionFile(fileRef).catch(() => {});
  }

  logAudit({
    user: auth.user,
    action: "SUBMISSION_DELETE",
    entityType: "submission",
    entityId: id,
    summary: `حذف فرم ارسالی ${id}`,
    ip: getClientIp(req),
  });
  return NextResponse.json({ ok: true });
}
