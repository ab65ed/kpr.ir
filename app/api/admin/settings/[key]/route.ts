import { NextResponse } from "next/server";
import { canEditSettings, forbiddenResponse, requireAdmin } from "@/lib/cms/auth";
import { SETTING_LABELS } from "@/lib/cms/collections";
import { getSetting, logAudit, upsertSetting } from "@/lib/cms/repo";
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
  const value = getSetting(key);
  if (value === null) {
    if (key === "page_headers") {
      return NextResponse.json({
        key,
        label: SETTING_LABELS[key] ?? key,
        value: PAGE_HEADER_DEFAULTS,
      });
    }
    return NextResponse.json({ error: "تنظیم یافت نشد." }, { status: 404 });
  }
  if (key === "page_headers" && typeof value === "object") {
    return NextResponse.json({
      key,
      label: SETTING_LABELS[key] ?? key,
      value: { ...PAGE_HEADER_DEFAULTS, ...(value as Record<string, unknown>) },
    });
  }
  return NextResponse.json({ key, label: SETTING_LABELS[key] ?? key, value });
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (!canEditSettings(auth.user.role)) return forbiddenResponse();

  const { key } = await params;
  if (!(key in SETTING_LABELS)) {
    return NextResponse.json({ error: "کلید تنظیم معتبر نیست." }, { status: 400 });
  }

  try {
    const body = (await req.json()) as { value?: unknown };
    if (body.value === undefined) {
      return NextResponse.json({ error: "مقدار تنظیم ارسال نشده است." }, { status: 400 });
    }
    const saved = upsertSetting(key, SETTING_LABELS[key], body.value);
    logAudit({
      user: auth.user,
      action: "SETTING_UPDATE",
      entityType: "settings",
      entityId: key,
      summary: `به‌روزرسانی تنظیمات «${SETTING_LABELS[key]}»`,
    });
    return NextResponse.json({ ok: true, key, value: saved });
  } catch {
    return NextResponse.json({ error: "خطا در ذخیره تنظیمات." }, { status: 500 });
  }
}
