import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { updateSubmissionStatus, deleteSubmission } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;
  const body = (await req.json()) as { status?: string };
  const ok = updateSubmissionStatus(id, String(body.status ?? ""));
  if (!ok) return NextResponse.json({ error: "وضعیت یا شناسه نامعتبر است." }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;
  const ok = deleteSubmission(id);
  if (!ok) return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
