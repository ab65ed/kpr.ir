import { NextResponse } from "next/server";
import { listSettings } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const data = listSettings();
  return NextResponse.json({ data });
}
