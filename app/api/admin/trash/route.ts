import { NextResponse } from "next/server";
import {
  allowedCollectionsFor,
  canViewTrash,
  forbiddenResponse,
  requireAdmin,
} from "@/lib/cms/auth";
import { countTrash, listTrash } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canViewTrash(auth.user.permissions)) {
    return forbiddenResponse("شما مجوز مشاهده سطل زباله را ندارید.");
  }
  const { searchParams } = new URL(req.url);
  const rawLimit = Number(searchParams.get("limit") ?? 50);
  const rawOffset = Number(searchParams.get("offset") ?? 0);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 300) : 50;
  const offset = Number.isFinite(rawOffset) ? Math.max(Math.trunc(rawOffset), 0) : 0;

  const allowedCols = allowedCollectionsFor(auth.user.permissions);
  const data = listTrash(limit, allowedCols, offset);
  const total = countTrash(allowedCols);

  return NextResponse.json({
    data,
    total,
    limit,
    offset,
    hasMore: offset + data.length < total,
  });
}
