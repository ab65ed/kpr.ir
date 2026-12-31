import { NextResponse } from "next/server";
import { SETTING_LABELS } from "@/lib/cms/collections";
import { listSettings } from "@/lib/cms/repo";
import { PAGE_HEADER_DEFAULTS } from "@/lib/page-headers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const data = listSettings()
    .filter((row) => Object.hasOwn(SETTING_LABELS, row.key))
    .map((row) =>
      row.key === "page_headers" && row.value && typeof row.value === "object"
        ? { ...row, value: { ...PAGE_HEADER_DEFAULTS, ...(row.value as Record<string, unknown>) } }
        : row,
    );
  return NextResponse.json({ data });
}
