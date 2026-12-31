import { NextResponse } from "next/server";
import { isValidCollection } from "@/lib/cms/collections";
import { countItems, getItem, listItems } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ collection: string }> },
) {
  const { collection } = await params;
  if (!isValidCollection(collection)) {
    return NextResponse.json({ error: "کالکشن معتبر نیست." }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (id) {
    const item = getItem(collection, id, { activeOnly: true });
    if (!item) return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });
    return NextResponse.json({ data: item });
  }

  const q = searchParams.get("q") ?? undefined;
  const type = collection === "auctions" ? (searchParams.get("type") ?? undefined) : undefined;
  const rawLimit = Number(searchParams.get("limit") ?? 200);
  const rawOffset = Number(searchParams.get("offset") ?? 0);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 500) : 200;
  const offset = Number.isFinite(rawOffset) ? Math.max(Math.trunc(rawOffset), 0) : 0;

  const items = listItems(collection, {
    activeOnly: true,
    q,
    type,
    limit,
    offset,
    orderByDate: collection === "events" || collection === "auctions",
  });
  const total = countItems(collection, { activeOnly: true, q, type });

  return NextResponse.json({
    data: items,
    count: items.length,
    total,
    limit,
    offset,
    hasMore: offset + items.length < total,
  });
}
