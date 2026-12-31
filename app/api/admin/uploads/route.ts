import { NextResponse } from "next/server";
import {
  canUploadMedia,
  canViewMedia,
  forbiddenResponse,
  requireAdmin,
  verifySameOrigin,
} from "@/lib/cms/auth";
import { getClientIp } from "@/lib/cms/rate-limit";
import { logAudit } from "@/lib/cms/repo";
import { countUploads, listUploads, saveUploadedFile } from "@/lib/cms/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canViewMedia(auth.user.permissions)) {
    return forbiddenResponse("شما مجوز مشاهده کتابخانه رسانه را ندارید.");
  }

  const { searchParams } = new URL(req.url);
  const rawLimit = Number(searchParams.get("limit") ?? 50);
  const rawOffset = Number(searchParams.get("offset") ?? 0);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 300) : 50;
  const offset = Number.isFinite(rawOffset) ? Math.max(Math.trunc(rawOffset), 0) : 0;

  const data = listUploads(limit, offset);
  const total = countUploads();

  return NextResponse.json({
    data,
    total,
    limit,
    offset,
    hasMore: offset + data.length < total,
  });
}

export async function POST(req: Request) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canUploadMedia(auth.user.permissions)) {
    return forbiddenResponse("شما مجوز بارگذاری فایل در کتابخانه رسانه را ندارید.");
  }

  try {
    const fd = await req.formData();
    const entry = fd.get("file");
    if (!(entry instanceof File)) {
      return NextResponse.json({ error: "فایل ارسال نشده است." }, { status: 400 });
    }
    const saved = await saveUploadedFile(entry);
    if (!saved.ok) {
      return NextResponse.json({ error: saved.error }, { status: 400 });
    }
    logAudit({
      user: auth.user,
      action: "UPLOAD_CREATE",
      entityType: "upload",
      entityId: saved.record.id,
      summary: `آپلود فایل «${saved.record.originalName}»`,
      ip: getClientIp(req),
    });
    return NextResponse.json({ ok: true, data: saved.record }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "خطا در آپلود فایل." }, { status: 500 });
  }
}
