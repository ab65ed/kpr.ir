import { NextResponse } from "next/server";
import { getSetting } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const { key } = await params;
  const value = getSetting(key);
  if (value === null) {
    return NextResponse.json({ error: "تنظیم یافت نشد." }, { status: 404 });
  }
  return NextResponse.json({ key, value });
}
