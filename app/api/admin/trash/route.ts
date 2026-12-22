import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { listTrash } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  return NextResponse.json({ data: listTrash() });
}
