import { NextResponse } from "next/server";
import {
  canManageCollection,
  canViewCollection,
  forbiddenResponse,
  requireAdmin,
} from "@/lib/cms/auth";
import { COLLECTION_MAP, isValidCollection } from "@/lib/cms/collections";
import { listItems, createItem, logAudit } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ collection: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { collection } = await params;
  if (!isValidCollection(collection)) {
    return NextResponse.json({ error: "کالکشن معتبر نیست." }, { status: 404 });
  }
  if (!canViewCollection(auth.user.permissions, collection)) {
    return forbiddenResponse("شما مجوز مشاهده این بخش را ندارید.");
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? undefined;
  const items = listItems(collection, {
    activeOnly: false,
    q,
    limit: 300,
    orderByDate: collection === "events" || collection === "auctions",
  });
  return NextResponse.json({ data: items });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ collection: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { collection } = await params;
  if (!isValidCollection(collection)) {
    return NextResponse.json({ error: "کالکشن معتبر نیست." }, { status: 404 });
  }
  if (!canManageCollection(auth.user.permissions, collection)) {
    return forbiddenResponse("شما مجوز ایجاد یا ویرایش در این بخش را ندارید.");
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const title = String(body.title ?? "").trim();
    if (!title) {
      return NextResponse.json({ error: "عنوان الزامی است." }, { status: 400 });
    }

    const created = createItem(collection, {
      slug: body.slug ? String(body.slug) : null,
      title,
      subtitle: body.subtitle ? String(body.subtitle) : null,
      summary: body.summary ? String(body.summary) : null,
      body: (body.body && typeof body.body === "object" ? body.body : {}) as Record<string, unknown>,
      image: body.image ? String(body.image) : null,
      status: body.status ? String(body.status) : undefined,
      priority: body.priority !== undefined ? Number(body.priority) : 0,
      isFeatured: Boolean(body.isFeatured),
      createdAt: body.createdAt ? String(body.createdAt) : undefined,
    });

    logAudit({
      user: auth.user,
      action: "ITEM_CREATE",
      entityType: collection,
      entityId: created.id,
      summary: `ایجاد «${created.title}» در ${COLLECTION_MAP.get(collection)?.label ?? collection}`,
    });

    return NextResponse.json({ ok: true, data: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "خطا در ایجاد آیتم جدید." }, { status: 500 });
  }
}
