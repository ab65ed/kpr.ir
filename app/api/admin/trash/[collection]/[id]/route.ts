import { NextResponse } from "next/server";
import {
  canEditCollection,
  canPurge,
  forbiddenResponse,
  requireAdmin,
} from "@/lib/cms/auth";
import { COLLECTION_MAP, isValidCollection } from "@/lib/cms/collections";
import { getItem, logAudit, purgeItem, restoreItem } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST restores a soft-deleted item back into its collection. */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ collection: string; id: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { collection, id } = await params;
  if (!isValidCollection(collection)) {
    return NextResponse.json({ error: "کالکشن معتبر نیست." }, { status: 404 });
  }
  if (!canEditCollection(auth.user.role, collection)) return forbiddenResponse();

  const existing = getItem(collection, id, { includeDeleted: true });
  const ok = restoreItem(collection, id);
  if (!ok) return NextResponse.json({ error: "مورد در سطل زباله یافت نشد." }, { status: 404 });

  logAudit({
    user: auth.user,
    action: "ITEM_RESTORE",
    entityType: collection,
    entityId: id,
    summary: `بازیابی «${existing?.title ?? id}» از سطل زباله (${COLLECTION_MAP.get(collection)?.label ?? collection})`,
  });
  return NextResponse.json({ ok: true });
}

/** DELETE permanently purges an item (admin only). */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ collection: string; id: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canPurge(auth.user.role)) return forbiddenResponse("حذف دائم فقط برای مدیر ارشد مجاز است.");

  const { collection, id } = await params;
  if (!isValidCollection(collection)) {
    return NextResponse.json({ error: "کالکشن معتبر نیست." }, { status: 404 });
  }
  const existing = getItem(collection, id, { includeDeleted: true });
  const ok = purgeItem(collection, id);
  if (!ok) return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });

  logAudit({
    user: auth.user,
    action: "ITEM_PURGE",
    entityType: collection,
    entityId: id,
    summary: `حذف دائم «${existing?.title ?? id}» از ${COLLECTION_MAP.get(collection)?.label ?? collection}`,
  });
  return NextResponse.json({ ok: true });
}
