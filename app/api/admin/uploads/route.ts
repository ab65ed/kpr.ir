import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { listUploads, saveUploadedFile } from "@/lib/cms/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  return NextResponse.json({ data: listUploads(150) });
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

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
    return NextResponse.json({ ok: true, data: saved.record }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "خطا در آپلود فایل." }, { status: 500 });
  }
}
