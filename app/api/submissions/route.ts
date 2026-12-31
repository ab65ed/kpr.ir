import { NextResponse } from "next/server";
import { consumeRateLimit, getClientIp } from "@/lib/cms/rate-limit";
import {
  createSubmission,
  getItem,
  type NewSubmissionAttachment,
} from "@/lib/cms/repo";
import {
  deletePrivateSubmissionFile,
  savePrivateSubmissionFile,
  validateUploadCandidate,
  type ValidatedUpload,
} from "@/lib/cms/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type FormType = "contact" | "survey" | "resume" | "invite_company" | "auction_bid";

type FormSchema = {
  textKeys: Set<string>;
  fileKeys: Set<string>;
};

const FORM_SCHEMAS: Record<FormType, FormSchema> = {
  contact: {
    textKeys: new Set(["firstName", "lastName", "phoneNumber", "email", "description"]),
    fileKeys: new Set([]),
  },
  survey: {
    textKeys: new Set([
      "informationPortal",
      "productType",
      "time",
      "productTime",
      "productQuality",
      "financialTransactions",
      "behavior",
      "easeOfContact",
      "easeOfWebsite",
      "supplyQuality",
      "companyName",
      "fullName",
      "suggestions",
      "email",
      "phoneNumber",
    ]),
    fileKeys: new Set([]),
  },
  resume: {
    textKeys: new Set(["jobId", "fullName", "phoneNumber", "email", "birthDay"]),
    fileKeys: new Set(["file", "resume", "cv"]),
  },
  invite_company: {
    textKeys: new Set([
      "name",
      "companyName",
      "nationalId",
      "economicCode",
      "address",
      "email",
      "phoneNumber",
      "context",
      "description",
    ]),
    fileKeys: new Set(["newspaper", "attachment", "catalog"]),
  },
  auction_bid: {
    textKeys: new Set([
      "auctionId",
      "auctionNumber",
      "auctionSubject",
      "fullName",
      "companyName",
      "phoneNumber",
      "email",
      "nationalID",
      "nationalId",
      "economicCode",
    ]),
    fileKeys: new Set(["file", "receipt"]),
  },
};

const MAX_SUBMISSIONS = 20;
const SUBMISSION_WINDOW_MS = 10 * 60 * 1000;
const MAX_JSON_BYTES = 128 * 1024;
const MAX_MULTIPART_BYTES = 22 * 1024 * 1024;
const MAX_COMBINED_FILE_BYTES = 20 * 1024 * 1024;
const MAX_FILES = 3;
const MAX_TEXT_FIELDS = 40;
const MAX_TEXT_LEN = 4000;

function isFormType(val: string): val is FormType {
  return Object.hasOwn(FORM_SCHEMAS, val);
}

function isEmailValid(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function normalizeDigits(val: string): string {
  return val
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\s\-+()]/g, "");
}

function validateTextValue(key: string, val: unknown): { ok: true; value: string | string[] } | { ok: false; error: string } {
  if (key === "informationPortal" && Array.isArray(val)) {
    if (val.length > 20) return { ok: false, error: "تعداد گزینه‌های انتخاب‌شده بیش از حد مجاز است." };
    const out: string[] = [];
    for (const item of val) {
      if (typeof item !== "string" || item.length > 200) {
        return { ok: false, error: "مقدار یکی از گزینه‌ها نامعتبر است." };
      }
      const trimmed = item.trim();
      if (trimmed) out.push(trimmed);
    }
    return { ok: true, value: out };
  }
  if (typeof val === "string") {
    if (val.length > MAX_TEXT_LEN) {
      return { ok: false, error: "طول یکی از فیلدهای متنی بیش از سقف مجاز است." };
    }
    return { ok: true, value: val.trim() };
  }
  if (typeof val === "number" && Number.isFinite(val)) {
    return { ok: true, value: String(val) };
  }
  return { ok: false, error: "نوع مقدار یکی از فیلدهای فرم نامعتبر است." };
}

function validateCommonFields(
  formType: FormType,
  payload: Record<string, unknown>,
  fileFields: string[],
): string | null {
  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  const phone = typeof payload.phoneNumber === "string" ? payload.phoneNumber.trim() : "";
  const nationalId = String(payload.nationalId ?? payload.nationalID ?? "").trim();
  const economicCode = typeof payload.economicCode === "string" ? payload.economicCode.trim() : "";

  if (email && !isEmailValid(email)) {
    return "فرمت ایمیل معتبر نیست.";
  }
  if (phone) {
    const digits = normalizeDigits(phone);
    if (!/^\d{7,15}$/.test(digits)) {
      return "شماره تماس واردشده معتبر نیست.";
    }
  }
  if (nationalId) {
    const digits = normalizeDigits(nationalId);
    if (!/^\d{8,12}$/.test(digits)) {
      return "کد/شناسه ملی واردشده معتبر نیست.";
    }
  }
  if (economicCode) {
    const digits = normalizeDigits(economicCode);
    if (!/^\d{8,16}$/.test(digits)) {
      return "کد اقتصادی واردشده معتبر نیست.";
    }
  }

  const hasAnyFile = fileFields.length > 0;
  const hasNewspaper = fileFields.includes("newspaper");

  if (formType === "contact") {
    if (!payload.firstName || !payload.lastName || !payload.phoneNumber || !payload.description) {
      return "لطفا تمام فیلدهای فرم تماس را تکمیل نمایید.";
    }
  } else if (formType === "survey") {
    if (!payload.companyName) {
      return "نام شرکت الزامی است.";
    }
  } else if (formType === "resume") {
    if (!payload.fullName || !payload.phoneNumber || !email || !hasAnyFile) {
      return "تکمیل فیلدهای الزامی و فایل رزومه ضروری است.";
    }
    if (typeof payload.jobId === "string" && payload.jobId) {
      const job = getItem("jobs", payload.jobId, { activeOnly: true });
      if (!job) {
        return "فرصت شغلی انتخاب‌شده معتبر یا فعال نیست.";
      }
    }
  } else if (formType === "invite_company") {
    if (!nationalId || !economicCode || !email || !hasNewspaper) {
      return "تکمیل اطلاعات شرکت و روزنامه رسمی ضروری است.";
    }
  } else if (formType === "auction_bid") {
    if (!payload.fullName || !payload.companyName || !nationalId || !email || !hasAnyFile) {
      return "تکمیل مشخصات و فیش واریزی ضروری است.";
    }
    if (typeof payload.auctionId === "string" && payload.auctionId) {
      const auction = getItem("auctions", payload.auctionId, { activeOnly: true });
      if (!auction) {
        return "آگهی مناقصه/مزایده انتخاب‌شده معتبر یا فعال نیست.";
      }
    }
  }

  return null;
}

export async function POST(req: Request) {
  const writtenFiles: string[] = [];
  try {
    const ip = getClientIp(req);
    const gate = consumeRateLimit(`sub:${ip}`, MAX_SUBMISSIONS, SUBMISSION_WINDOW_MS);
    if (!gate.allowed) {
      return NextResponse.json(
        { error: "تعداد درخواست‌های شما بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید." },
        { status: 429, headers: { "Retry-After": String(gate.retryAfterSec) } },
      );
    }

    const contentType = req.headers.get("content-type") ?? "";
    const isMultipart = contentType.includes("multipart/form-data");
    const contentLengthHeader = req.headers.get("content-length");
    if (contentLengthHeader) {
      const contentLength = Number(contentLengthHeader);
      const maxLen = isMultipart ? MAX_MULTIPART_BYTES : MAX_JSON_BYTES;
      if (Number.isFinite(contentLength) && contentLength > maxLen) {
        return NextResponse.json(
          { error: "حجم درخواست بیش از سقف مجاز است." },
          { status: 413 },
        );
      }
    }

    let formType: FormType;
    let payload: Record<string, unknown> = {};
    let candidateFiles: { field: string; file: File }[] = [];

    if (isMultipart) {
      let fd: FormData;
      try {
        fd = await req.formData();
      } catch {
        return NextResponse.json({ error: "ساختار فرم ارسالی نامعتبر است." }, { status: 400 });
      }
      const rawType = String(fd.get("formType") ?? "").trim();
      if (!isFormType(rawType)) {
        return NextResponse.json({ error: "نوع فرم نامعتبر است." }, { status: 400 });
      }
      formType = rawType;
      const schema = FORM_SCHEMAS[formType];

      let textCount = 0;
      for (const [k, v] of fd.entries()) {
        if (k === "formType") continue;
        if (v instanceof File) {
          if (v.size === 0) continue;
          if (!schema.fileKeys.has(k)) {
            return NextResponse.json(
              { error: "ارسال فایل پیوست برای این فرم یا فیلد مجاز نیست." },
              { status: 400 },
            );
          }
          candidateFiles.push({ field: k, file: v });
          if (candidateFiles.length > MAX_FILES) {
            return NextResponse.json(
              { error: "حداکثر ۳ فایل پیوست در هر درخواست مجاز است." },
              { status: 400 },
            );
          }
        } else {
          textCount++;
          if (textCount > MAX_TEXT_FIELDS) {
            return NextResponse.json(
              { error: "تعداد فیلدهای ارسالی بیش از حد مجاز است." },
              { status: 400 },
            );
          }
          if (!schema.textKeys.has(k)) continue; // Strip unknown/forged keys (including attachments)
          const checked = validateTextValue(k, v);
          if (!checked.ok) {
            return NextResponse.json({ error: checked.error }, { status: 400 });
          }
          if (k === "informationPortal") {
            const prev = payload[k];
            if (Array.isArray(prev)) prev.push(String(checked.value));
            else if (typeof prev === "string" && prev) payload[k] = [prev, String(checked.value)];
            else payload[k] = checked.value;
          } else {
            payload[k] = checked.value;
          }
        }
      }
    } else {
      const rawText = await req.text();
      if (Buffer.byteLength(rawText, "utf8") > MAX_JSON_BYTES) {
        return NextResponse.json(
          { error: "حجم درخواست بیش از سقف مجاز است." },
          { status: 413 },
        );
      }
      let body: Record<string, unknown>;
      try {
        const parsed = JSON.parse(rawText);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return NextResponse.json({ error: "ساختار JSON نامعتبر است." }, { status: 400 });
        }
        body = parsed as Record<string, unknown>;
      } catch {
        return NextResponse.json({ error: "ساختار JSON نامعتبر است." }, { status: 400 });
      }
      const rawType = String(body.formType ?? "").trim();
      if (!isFormType(rawType)) {
        return NextResponse.json({ error: "نوع فرم نامعتبر است." }, { status: 400 });
      }
      formType = rawType;
      const schema = FORM_SCHEMAS[formType];

      const entries = Object.entries(body);
      if (entries.length > MAX_TEXT_FIELDS + 1) {
        return NextResponse.json(
          { error: "تعداد فیلدهای ارسالی بیش از حد مجاز است." },
          { status: 400 },
        );
      }
      for (const [k, v] of entries) {
        if (k === "formType" || v === undefined || v === null) continue;
        if (!schema.textKeys.has(k)) continue; // Strip unknown/forged keys (including attachments)
        const checked = validateTextValue(k, v);
        if (!checked.ok) {
          return NextResponse.json({ error: checked.error }, { status: 400 });
        }
        payload[k] = checked.value;
      }
    }

    // Unified validation across both JSON and multipart channels (F-05)
    const validationErr = validateCommonFields(
      formType,
      payload,
      candidateFiles.map((f) => f.field),
    );
    if (validationErr) {
      return NextResponse.json({ error: validationErr }, { status: 400 });
    }

    // Check combined file size and validate every file's magic bytes in memory
    let totalFileBytes = 0;
    const validatedFiles: { field: string; data: ValidatedUpload }[] = [];
    for (const item of candidateFiles) {
      totalFileBytes += item.file.size;
      if (totalFileBytes > MAX_COMBINED_FILE_BYTES) {
        return NextResponse.json(
          { error: "مجموع حجم فایل‌های پیوست نباید بیشتر از ۲۰ مگابایت باشد." },
          { status: 413 },
        );
      }
      const checked = await validateUploadCandidate(item.file, { allowSvg: false });
      if (!checked.ok) {
        return NextResponse.json({ error: checked.error }, { status: 400 });
      }
      validatedFiles.push({ field: item.field, data: checked.data });
    }

    // Persist validated attachments into private storage
    let attachmentPath: string | null = null;
    const attachmentMeta: NewSubmissionAttachment[] = [];
    const attachmentsMap: Record<string, string> = {};

    for (const item of validatedFiles) {
      const saved = await savePrivateSubmissionFile(item.data);
      writtenFiles.push(saved.filename);
      attachmentsMap[item.field] = saved.url;
      if (!attachmentPath) attachmentPath = saved.url;
      attachmentMeta.push({
        filename: saved.filename,
        fieldName: item.field,
        originalName: item.data.originalName,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
      });
    }
    if (Object.keys(attachmentsMap).length > 0) {
      payload.attachments = attachmentsMap;
    }

    const combinedName = `${payload.firstName ?? ""} ${payload.lastName ?? ""}`.trim();
    const fullName =
      String(payload.fullName ?? (combinedName || payload.name || payload.companyName || "")).trim() ||
      null;
    const email = typeof payload.email === "string" && payload.email ? payload.email : null;
    const phone = typeof payload.phoneNumber === "string" && payload.phoneNumber ? payload.phoneNumber : null;

    const record = createSubmission({
      formType,
      fullName,
      email,
      phone,
      payload,
      attachmentPath,
      attachments: attachmentMeta,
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
