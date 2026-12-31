import { NextResponse } from "next/server";
import {
  canManageCollection,
  canViewCollection,
  forbiddenResponse,
  requireAdmin,
} from "@/lib/cms/auth";
import { COLLECTION_MAP, isValidCollection } from "@/lib/cms/collections";
import { getItem, updateItem, deleteItem, logAudit } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ collection: string; id: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { collection, id } = await params;
  if (!isValidCollection(collection)) {
    return NextResponse.json({ error: "کالکشن معتبر نیست." }, { status: 404 });
  }
  if (!canViewCollection(auth.user.permissions, collection)) {
    return forbiddenResponse("شما مجوز مشاهده این بخش را ندارید.");
  }

  const item = getItem(collection, id);
  if (!item) return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });
  return NextResponse.json({ data: item });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ collection: string; id: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { collection, id } = await params;
  if (!isValidCollection(collection)) {
    return NextResponse.json({ error: "کالکشن معتبر نیست." }, { status: 404 });
  }
  if (!canManageCollection(auth.user.permissions, collection)) {
    return forbiddenResponse("شما مجوز ویرایش در این بخش را ندارید.");
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const updated = updateItem(collection, id, {
      slug: body.slug !== undefined ? (body.slug ? String(body.slug) : null) : undefined,
      title: body.title !== undefined ? String(body.title) : undefined,
      subtitle: body.subtitle !== undefined ? (body.subtitle ? String(body.subtitle) : null) : undefined,
      summary: body.summary !== undefined ? (body.summary ? String(body.summary) : null) : undefined,
      body: body.body && typeof body.body === "object" ? (body.body as Record<string, unknown>) : undefined,
      image: body.image !== undefined ? (body.image ? String(body.image) : null) : undefined,
      status: body.status !== undefined ? String(body.status) : undefined,
      priority: body.priority !== undefined ? Number(body.priority) : undefined,
      isFeatured: body.isFeatured !== undefined ? Boolean(body.isFeatured) : undefined,
      createdAt: body.createdAt !== undefined ? String(body.createdAt) : undefined,
    });
    if (!updated) return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });

    logAudit({
      user: auth.user,
      action: "ITEM_UPDATE",
      entityType: collection,
      entityId: updated.id,
      summary: `ویرایش «${updated.title}» در ${COLLECTION_MAP.get(collection)?.label ?? collection}`,
    });
    return NextResponse.json({ ok: true, data: updated });
  } catch {
    return NextResponse.json({ error: "خطا در ویرایش آیتم." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ collection: string; id: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { collection, id } = await params;
  if (!isValidCollection(collection)) {
    return NextResponse.json({ error: "کالکشن معتبر نیست." }, { status: 404 });
  }
  if (!canManageCollection(auth.user.permissions, collection)) {
    return forbiddenResponse("شما مجوز حذف در این بخش را ندارید.");
  }

  const existing = getItem(collection, id);
  const ok = deleteItem(collection, id);
  if (!ok) return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });

  logAudit({
    user: auth.user,
    action: "ITEM_TRASH",
    entityType: collection,
    entityId: id,
    summary: `انتقال «${existing?.title ?? id}» به سطل زباله (${COLLECTION_MAP.get(collection)?.label ?? collection})`,
  });
  return NextResponse.json({ ok: true });
}
