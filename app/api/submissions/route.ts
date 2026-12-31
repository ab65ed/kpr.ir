import { NextResponse } from "next/server";
import { createSubmission } from "@/lib/cms/repo";
import {
  deletePrivateSubmissionFile,
  savePrivateSubmissionFile,
  validateUploadCandidate,
  type ValidatedUpload,
} from "@/lib/cms/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set([
  "contact",
  "survey",
  "resume",
  "invite_company",
  "auction_bid",
]);

const MAX_SUBMISSIONS = 20;
const SUBMISSION_WINDOW_MS = 10 * 60 * 1000;
const submissionAttempts = new Map<string, { count: number; resetAt: number }>();

function checkSubmissionLimit(req: Request): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();
  if (submissionAttempts.size > 500) {
    for (const [k, v] of submissionAttempts) {
      if (v.resetAt <= now) submissionAttempts.delete(k);
    }
  }
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const key = fwd || req.headers.get("x-real-ip")?.trim() || "local";
  const entry = submissionAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    submissionAttempts.set(key, { count: 1, resetAt: now + SUBMISSION_WINDOW_MS });
    return { allowed: true };
  }
  if (entry.count >= MAX_SUBMISSIONS) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  submissionAttempts.set(key, { count: entry.count + 1, resetAt: entry.resetAt });
  return { allowed: true };
}

function isEmailValid(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(req: Request) {
  const writtenFiles: string[] = [];
  try {
    const gate = checkSubmissionLimit(req);
    if (!gate.allowed) {
      return NextResponse.json(
        { error: "تعداد درخواست‌های شما بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید." },
        { status: 429, headers: { "Retry-After": String(gate.retryAfterSec) } },
      );
    }
    const contentType = req.headers.get("content-type") ?? "";
    let formType = "";
    let fullName: string | null = null;
    let email: string | null = null;
    let phone: string | null = null;
    let payload: Record<string, unknown> = {};
    let attachmentPath: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      formType = String(fd.get("formType") ?? "").trim();
      if (!ALLOWED_TYPES.has(formType)) {
        return NextResponse.json({ error: "نوع فرم نامعتبر است." }, { status: 400 });
      }

      // 1) Separate text fields and candidate files without writing to disk yet
      const candidateFiles: { field: string; file: File }[] = [];
      for (const [k, v] of fd.entries()) {
        if (k === "formType") continue;
        if (v instanceof File) {
          if (v.size === 0) continue;
          candidateFiles.push({ field: k, file: v });
        } else {
          payload[k] = String(v).trim();
        }
      }

      fullName = String(payload.fullName ?? payload.name ?? payload.companyName ?? "").trim() || null;
      email = String(payload.email ?? "").trim() || null;
      phone = String(payload.phoneNumber ?? "").trim() || null;

      // 2) Validate all text fields and required attachment presence before disk I/O
      if (email && !isEmailValid(email)) {
        return NextResponse.json({ error: "فرمت ایمیل معتبر نیست." }, { status: 400 });
      }
      const hasAnyFile = candidateFiles.length > 0;
      const hasNewspaper = candidateFiles.some((f) => f.field === "newspaper");
      if (formType === "resume" && (!payload.fullName || !payload.phoneNumber || !email || !hasAnyFile)) {
        return NextResponse.json({ error: "تکمیل فیلدهای الزامی و فایل رزومه ضروری است." }, { status: 400 });
      }
      if (formType === "invite_company" && (!payload.nationalId || !payload.economicCode || !email || !hasNewspaper)) {
        return NextResponse.json({ error: "تکمیل اطلاعات شرکت و روزنامه رسمی ضروری است." }, { status: 400 });
      }
      if (formType === "auction_bid" && (!payload.fullName || !payload.companyName || !payload.nationalID || !email || !hasAnyFile)) {
        return NextResponse.json({ error: "تکمیل مشخصات و فیش واریزی ضروری است." }, { status: 400 });
      }

      // 3) Validate every file's size, extension (no SVG), and magic-byte signature in memory
      const validatedFiles: { field: string; data: ValidatedUpload }[] = [];
      for (const item of candidateFiles) {
        const checked = await validateUploadCandidate(item.file, { allowSvg: false });
        if (!checked.ok) {
          return NextResponse.json({ error: checked.error }, { status: 400 });
        }
        validatedFiles.push({ field: item.field, data: checked.data });
      }

      // 4) All validations passed — persist attachments into private storage
      const attachments: Record<string, string> = {};
      for (const item of validatedFiles) {
        const saved = await savePrivateSubmissionFile(item.data);
        writtenFiles.push(saved.filename);
        attachments[item.field] = saved.url;
        if (!attachmentPath) attachmentPath = saved.url;
      }
      if (Object.keys(attachments).length > 0) {
        payload.attachments = attachments;
      }
    } else {
      const body = (await req.json()) as Record<string, unknown>;
      formType = String(body.formType ?? "").trim();
      if (!ALLOWED_TYPES.has(formType)) {
        return NextResponse.json({ error: "نوع فرم نامعتبر است." }, { status: 400 });
      }
      const { formType: _drop, ...rest } = body;
      payload = rest;
      const combinedName = `${rest.firstName ?? ""} ${rest.lastName ?? ""}`.trim();
      fullName =
        String(rest.fullName ?? (combinedName || rest.companyName || "")).trim() || null;
      email = rest.email ? String(rest.email).trim() : null;
      phone = rest.phoneNumber ? String(rest.phoneNumber).trim() : null;

      if (email && !isEmailValid(email)) {
        return NextResponse.json({ error: "فرمت ایمیل معتبر نیست." }, { status: 400 });
      }
      if (formType === "contact" && (!rest.firstName || !rest.lastName || !rest.phoneNumber || !rest.description)) {
        return NextResponse.json({ error: "لطفا تمام فیلدهای فرم تماس را تکمیل نمایید." }, { status: 400 });
      }
      if (formType === "survey" && !rest.companyName) {
        return NextResponse.json({ error: "نام شرکت الزامی است." }, { status: 400 });
      }
      if (formType === "resume" || formType === "invite_company" || formType === "auction_bid") {
        return NextResponse.json({ error: "ارسال فایل پیوست برای این فرم الزامی است." }, { status: 400 });
      }
    }

    const record = createSubmission({
      formType: formType as "contact" | "survey" | "resume" | "invite_company" | "auction_bid",
      fullName,
      email,
      phone,
      payload,
      attachmentPath,
    });

    return NextResponse.json(
      { ok: true, id: record.id, trackingCode: record.trackingCode },
      { status: 201 },
    );
  } catch {
    for (const filename of writtenFiles) {
      await deletePrivateSubmissionFile(filename).catch(() => {});
    }
    return NextResponse.json({ error: "خطا در ثبت اطلاعات فرم." }, { status: 500 });
  }
}
