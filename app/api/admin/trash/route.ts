import { NextResponse } from "next/server";
import {
  allowedCollectionsFor,
  canViewTrash,
  forbiddenResponse,
  requireAdmin,
} from "@/lib/cms/auth";
import { listTrash } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canViewTrash(auth.user.permissions)) {
    return forbiddenResponse("شما مجوز مشاهده سطل زباله را ندارید.");
  }
  const allowedCols = allowedCollectionsFor(auth.user.permissions);
  return NextResponse.json({ data: listTrash(200, allowedCols) });
}
