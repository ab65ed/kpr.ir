import { NextResponse } from "next/server";
import {
  canManageCollection,
  canViewCollection,
  forbiddenResponse,
  requireAdmin,
  verifySameOrigin,
} from "@/lib/cms/auth";
import { COLLECTION_MAP, isValidCollection } from "@/lib/cms/collections";
import { getClientIp } from "@/lib/cms/rate-limit";
import { getItem, updateItem, deleteItem, logAudit } from "@/lib/cms/repo";
import { validateItemPayload } from "@/lib/cms/validation";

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
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { collection, id } = await params;
  if (!isValidCollection(collection)) {
    return NextResponse.json({ error: "کالکشن معتبر نیست." }, { status: 404 });
  }
  if (!canManageCollection(auth.user.permissions, collection)) {
    return forbiddenResponse("شما مجوز ویرایش در این بخش را ندارید.");
  }

  let rawBody: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "ساختار JSON نامعتبر است." }, { status: 400 });
    }
    rawBody = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "ساختار JSON نامعتبر است." }, { status: 400 });
  }

  const checked = validateItemPayload(collection, rawBody, "patch");
  if (!checked.ok) {
    return NextResponse.json({ error: checked.error }, { status: 400 });
  }

  const expectedUpdatedAt =
    typeof rawBody.expectedUpdatedAt === "string" && rawBody.expectedUpdatedAt.trim()
      ? rawBody.expectedUpdatedAt.trim()
      : undefined;

  try {
    const result = updateItem(collection, id, checked.data, expectedUpdatedAt);
    if (!result.ok) {
      if (result.reason === "conflict") {
        return NextResponse.json(
          {
            error: "این رکورد همزمان توسط کاربر دیگری تغییر کرده است. لطفاً پنجره ویرایش را ببندید و دوباره باز کنید.",
            currentUpdatedAt: result.currentUpdatedAt,
          },
          { status: 409 },
        );
      }
      return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });
    }

    logAudit({
      user: auth.user,
      action: "ITEM_UPDATE",
      entityType: collection,
      entityId: result.data.id,
      summary: `ویرایش «${result.data.title}» در ${COLLECTION_MAP.get(collection)?.label ?? collection}`,
      ip: getClientIp(req),
    });
    return NextResponse.json({ ok: true, data: result.data });
  } catch {
    return NextResponse.json({ error: "خطا در ویرایش آیتم." }, { status: 500 });
  }
}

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
    ip: getClientIp(req),
  });
  return NextResponse.json({ ok: true });
}
