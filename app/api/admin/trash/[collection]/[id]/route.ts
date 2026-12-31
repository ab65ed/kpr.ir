import { NextResponse } from "next/server";
import {
  canManageCollection,
  canPurgeTrash,
  canRestoreTrash,
  forbiddenResponse,
  requireAdmin,
  verifySameOrigin,
} from "@/lib/cms/auth";
import { COLLECTION_MAP, isValidCollection } from "@/lib/cms/collections";
import { getClientIp } from "@/lib/cms/rate-limit";
import { getItem, logAudit, purgeItem, restoreItem } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST restores a soft-deleted item back into its collection. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ collection: string; id: string }> },
) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { collection, id } = await params;
  if (!isValidCollection(collection)) {
    return NextResponse.json({ error: "کالکشن معتبر نیست." }, { status: 404 });
  }
  if (!canRestoreTrash(auth.user.permissions) || !canManageCollection(auth.user.permissions, collection)) {
    return forbiddenResponse("شما مجوز بازیابی آیتم‌های این بخش را ندارید.");
  }

  const existing = getItem(collection, id, { includeDeleted: true });
  const ok = restoreItem(collection, id);
  if (!ok) return NextResponse.json({ error: "مورد در سطل زباله یافت نشد." }, { status: 404 });

  logAudit({
    user: auth.user,
    action: "ITEM_RESTORE",
    entityType: collection,
    entityId: id,
    summary: `بازیابی «${existing?.title ?? id}» از سطل زباله (${COLLECTION_MAP.get(collection)?.label ?? collection})`,
    ip: getClientIp(req),
  });
  return NextResponse.json({ ok: true });
}

/** DELETE permanently purges an item that is already in the recycle bin. */
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ collection: string; id: string }> },
) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { collection, id } = await params;
  if (!isValidCollection(collection)) {
    return NextResponse.json({ error: "کالکشن معتبر نیست." }, { status: 404 });
  }
  if (!canPurgeTrash(auth.user.permissions) || !canManageCollection(auth.user.permissions, collection)) {
    return forbiddenResponse("حذف دائم برای نقش شما مجاز نیست.");
  }

  const existing = getItem(collection, id, { includeDeleted: true });
  const ok = purgeItem(collection, id);
  if (!ok) return NextResponse.json({ error: "مورد در سطل زباله یافت نشد." }, { status: 404 });

  logAudit({
    user: auth.user,
    action: "ITEM_PURGE",
    entityType: collection,
    entityId: id,
    summary: `حذف دائم «${existing?.title ?? id}» از ${COLLECTION_MAP.get(collection)?.label ?? collection}`,
    ip: getClientIp(req),
  });
  return NextResponse.json({ ok: true });
}
