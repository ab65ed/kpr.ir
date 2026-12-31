import { NextResponse } from "next/server";
import { isValidCollection } from "@/lib/cms/collections";
import { listItems, getItem } from "@/lib/cms/repo";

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
  const type = searchParams.get("type") ?? undefined;
  const limit = Number(searchParams.get("limit") ?? 200);
  let items = listItems(collection, {
    activeOnly: true,
    q,
    limit: Number.isFinite(limit) ? limit : 200,
    orderByDate: collection === "events" || collection === "auctions",
  });

  if (collection === "auctions" && type) {
    items = items.filter((item) => item.body.type === type);
  }

  return NextResponse.json({ data: items, count: items.length });
}
