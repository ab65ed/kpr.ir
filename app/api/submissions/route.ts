import { NextResponse } from "next/server";
import { createSubmission } from "@/lib/cms/repo";
import { saveUploadedFile } from "@/lib/cms/uploads";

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

      const attachments: Record<string, string> = {};
      for (const [k, v] of fd.entries()) {
        if (k === "formType") continue;
        if (v instanceof File) {
          if (v.size === 0) continue;
          const saved = await saveUploadedFile(v);
          if (!saved.ok) {
            return NextResponse.json({ error: saved.error }, { status: 400 });
          }
          attachments[k] = saved.record.url;
          if (!attachmentPath) attachmentPath = saved.record.url;
        } else {
          payload[k] = String(v).trim();
        }
      }
      if (Object.keys(attachments).length > 0) {
        payload.attachments = attachments;
      }

      fullName = String(payload.fullName ?? payload.name ?? payload.companyName ?? "").trim() || null;
      email = String(payload.email ?? "").trim() || null;
      phone = String(payload.phoneNumber ?? "").trim() || null;

      if (email && !isEmailValid(email)) {
        return NextResponse.json({ error: "فرمت ایمیل معتبر نیست." }, { status: 400 });
      }
      if (formType === "resume" && (!payload.fullName || !payload.phoneNumber || !email || !attachmentPath)) {
        return NextResponse.json({ error: "تکمیل فیلدهای الزامی و فایل رزومه ضروری است." }, { status: 400 });
      }
      if (formType === "invite_company" && (!payload.nationalId || !payload.economicCode || !email || !attachments.newspaper)) {
        return NextResponse.json({ error: "تکمیل اطلاعات شرکت و روزنامه رسمی ضروری است." }, { status: 400 });
      }
      if (formType === "auction_bid" && (!payload.fullName || !payload.companyName || !payload.nationalID || !email || !attachmentPath)) {
        return NextResponse.json({ error: "تکمیل مشخصات و فیش واریزی ضروری است." }, { status: 400 });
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
    return NextResponse.json({ error: "خطا در ثبت اطلاعات فرم." }, { status: 500 });
  }
}
