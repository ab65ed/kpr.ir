import { NextResponse } from "next/server";
import {
  canManageSetting,
  canViewSetting,
  forbiddenResponse,
  requireAdmin,
  verifySameOrigin,
} from "@/lib/cms/auth";
import { SETTING_LABELS } from "@/lib/cms/collections";
import { getClientIp } from "@/lib/cms/rate-limit";
import { getSettingWithMeta, upsertSetting, logAudit } from "@/lib/cms/repo";
import { validateSettingPayload } from "@/lib/cms/validation";
import { PAGE_HEADER_DEFAULTS } from "@/lib/page-headers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { key } = await params;
  if (!Object.hasOwn(SETTING_LABELS, key)) {
    return NextResponse.json({ error: "کلید تنظیم معتبر نیست." }, { status: 400 });
  }
  if (!canViewSetting(auth.user.permissions, key)) {
    return forbiddenResponse("شما مجوز مشاهده این بخش از تنظیمات را ندارید.");
  }

  const record = getSettingWithMeta(key);
  if (record === null) {
    if (key === "page_headers") {
      return NextResponse.json({
        key,
        label: SETTING_LABELS[key],
        value: PAGE_HEADER_DEFAULTS,
        updatedAt: null,
      });
    }
    return NextResponse.json({ error: "تنظیم یافت نشد." }, { status: 404 });
  }
  if (key === "page_headers" && record.value && typeof record.value === "object") {
    return NextResponse.json({
      key,
      label: SETTING_LABELS[key],
      value: { ...PAGE_HEADER_DEFAULTS, ...(record.value as Record<string, unknown>) },
      updatedAt: record.updatedAt,
    });
  }
  return NextResponse.json({
    key,
    label: SETTING_LABELS[key],
    value: record.value,
    updatedAt: record.updatedAt,
  });
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const csrfErr = verifySameOrigin(req);
  if (csrfErr) return csrfErr;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { key } = await params;
  if (!Object.hasOwn(SETTING_LABELS, key)) {
    return NextResponse.json({ error: "کلید تنظیم معتبر نیست." }, { status: 400 });
  }
  if (!canManageSetting(auth.user.permissions, key)) {
    return forbiddenResponse("شما مجوز ویرایش این بخش از تنظیمات را ندارید.");
  }

  let body: { value?: unknown; expectedUpdatedAt?: string };
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "ساختار JSON نامعتبر است." }, { status: 400 });
    }
    body = parsed as { value?: unknown; expectedUpdatedAt?: string };
  } catch {
    return NextResponse.json({ error: "ساختار JSON نامعتبر است." }, { status: 400 });
  }

  if (body.value === undefined) {
    return NextResponse.json({ error: "مقدار تنظیم ارسال نشده است." }, { status: 400 });
  }

  const checked = validateSettingPayload(key, body.value);
  if (!checked.ok) {
    return NextResponse.json({ error: checked.error }, { status: 400 });
  }

  const expectedUpdatedAt =
    typeof body.expectedUpdatedAt === "string" && body.expectedUpdatedAt.trim()
      ? body.expectedUpdatedAt.trim()
      : undefined;

  try {
    const saved = upsertSetting(key, SETTING_LABELS[key], checked.value, expectedUpdatedAt);
    if (!saved.ok) {
      return NextResponse.json(
        {
          error: "این تنظیمات همزمان توسط کاربر دیگری تغییر کرده است. لطفاً صفحه را تازه‌سازی کنید.",
          currentUpdatedAt: saved.currentUpdatedAt,
        },
        { status: 409 },
      );
    }

    logAudit({
      user: auth.user,
      action: "SETTING_UPDATE",
      entityType: "settings",
      entityId: key,
      summary: `به‌روزرسانی تنظیمات «${SETTING_LABELS[key]}»`,
      ip: getClientIp(req),
    });
    return NextResponse.json({
      ok: true,
      key,
      value: saved.value,
      updatedAt: saved.updatedAt,
    });
  } catch {
    return NextResponse.json({ error: "خطا در ذخیره تنظیمات." }, { status: 500 });
  }
}
