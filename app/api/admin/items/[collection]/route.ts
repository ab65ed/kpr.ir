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
import { countItems, createItem, listItems, logAudit } from "@/lib/cms/repo";
import { validateItemPayload } from "@/lib/cms/validation";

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
  const status = searchParams.get("status") ?? undefined;
  const rawLimit = Number(searchParams.get("limit") ?? 50);
  const rawOffset = Number(searchParams.get("offset") ?? 0);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 300) : 50;
  const offset = Number.isFinite(rawOffset) ? Math.max(Math.trunc(rawOffset), 0) : 0;

  const data = listItems(collection, {
    activeOnly: false,
    q,
    status,
    limit,
    offset,
    orderByDate: collection === "events" || collection === "auctions",
  });
  const total = countItems(collection, { activeOnly: false, q, status });

  return NextResponse.json({
    data,
    total,
    limit,
    offset,
    hasMore: offset + data.length < total,
  });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ collection: string }> },
) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { collection } = await params;
  if (!isValidCollection(collection)) {
    return NextResponse.json({ error: "کالکشن معتبر نیست." }, { status: 404 });
  }
  if (!canManageCollection(auth.user.permissions, collection)) {
    return forbiddenResponse("شما مجوز ایجاد یا ویرایش در این بخش را ندارید.");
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

  const checked = validateItemPayload(collection, rawBody, "create");
  if (!checked.ok) {
    return NextResponse.json({ error: checked.error }, { status: 400 });
  }

  try {
    const meta = COLLECTION_MAP.get(collection);
    const created = createItem(collection, {
      ...checked.data,
      title: checked.data.title!,
      status: checked.data.status ?? meta?.defaultStatus,
    });

    logAudit({
      user: auth.user,
      action: "ITEM_CREATE",
      entityType: collection,
      entityId: created.id,
      summary: `ایجاد «${created.title}» در ${meta?.label ?? collection}`,
      ip: getClientIp(req),
    });

    return NextResponse.json({ ok: true, data: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "خطا در ایجاد آیتم جدید." }, { status: 500 });
  }
}
