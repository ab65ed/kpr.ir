import { NextResponse } from "next/server";
import { SETTING_LABELS } from "@/lib/cms/collections";
import { getSetting } from "@/lib/cms/repo";
import { PAGE_HEADER_DEFAULTS } from "@/lib/page-headers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const { key } = await params;
  if (!Object.hasOwn(SETTING_LABELS, key)) {
    return NextResponse.json({ error: "تنظیم یافت نشد." }, { status: 404 });
  }
  const value = getSetting(key);
  if (value === null) {
    if (key === "page_headers") {
      return NextResponse.json({ key, value: PAGE_HEADER_DEFAULTS });
    }
    return NextResponse.json({ error: "تنظیم یافت نشد." }, { status: 404 });
  }
  if (key === "page_headers" && typeof value === "object") {
    return NextResponse.json({
      key,
      value: { ...PAGE_HEADER_DEFAULTS, ...(value as Record<string, unknown>) },
    });
  }
  return NextResponse.json({ key, value });
}
