import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { deleteUpload } from "@/lib/cms/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;
  const ok = await deleteUpload(id);
  if (!ok) return NextResponse.json({ error: "فایل یافت نشد." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
