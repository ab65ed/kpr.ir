import { NextResponse } from "next/server";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { UPLOADS_DIR } from "@/lib/cms/db";
import { getUploadMime } from "@/lib/cms/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  const safeName = path.basename(name);
  if (!safeName || safeName !== name || safeName.includes("..")) {
    return NextResponse.json({ error: "نام فایل نامعتبر است." }, { status: 400 });
  }

  const full = path.join(UPLOADS_DIR, safeName);
  if (!existsSync(full)) {
    return NextResponse.json({ error: "فایل یافت نشد." }, { status: 404 });
  }

  const bytes = await readFile(full);
  const mime = getUploadMime(safeName);
  const headers: Record<string, string> = {
    "Content-Type": mime,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=31536000, immutable",
  };
  if (mime === "image/svg+xml") {
    headers["Content-Security-Policy"] = "default-src 'none'; sandbox";
  }
  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers,
  });
}
