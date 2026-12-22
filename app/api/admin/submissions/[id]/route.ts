import { NextResponse } from "next/server";
import { canEditSubmissions, forbiddenResponse, requireAdmin } from "@/lib/cms/auth";
import { updateSubmissionStatus, deleteSubmission, logAudit } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canEditSubmissions(auth.user.role)) return forbiddenResponse();

  const { id } = await params;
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
  if (!canEditSubmissions(auth.user.role)) return forbiddenResponse();

  const { id } = await params;
  const ok = deleteSubmission(id);
  if (!ok) return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });
  logAudit({
    user: auth.user,
    action: "SUBMISSION_DELETE",
    entityType: "submission",
    entityId: id,
    summary: `حذف فرم ارسالی ${id}`,
  });
  return NextResponse.json({ ok: true });
}
