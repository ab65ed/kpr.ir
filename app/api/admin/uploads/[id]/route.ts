import { NextResponse } from "next/server";
import { canDeleteMedia, forbiddenResponse, requireAdmin } from "@/lib/cms/auth";
import { logAudit } from "@/lib/cms/repo";
import { deleteUpload } from "@/lib/cms/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canDeleteMedia(auth.user.permissions)) {
    return forbiddenResponse("حذف فایل از کتابخانه رسانه برای نقش شما مجاز نیست.");
  }

  const { id } = await params;
  const ok = await deleteUpload(id);
  if (!ok) return NextResponse.json({ error: "فایل یافت نشد." }, { status: 404 });
  logAudit({
    user: auth.user,
    action: "UPLOAD_DELETE",
    entityType: "upload",
    entityId: id,
    summary: `حذف فایل رسانه با شناسه ${id}`,
  });
  return NextResponse.json({ ok: true });
}
