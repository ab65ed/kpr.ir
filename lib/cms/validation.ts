import { COLLECTION_MAP, SETTING_LABELS, type CollectionKey } from "./collections";

export type ValidatedItemInput = {
  slug?: string | null;
  title?: string;
  subtitle?: string | null;
  summary?: string | null;
  body?: Record<string, unknown>;
  image?: string | null;
  status?: string;
  priority?: number;
  isFeatured?: boolean;
  createdAt?: string;
};

const MAX_BODY_JSON_BYTES = 200_000;
const MAX_SETTING_JSON_BYTES = 200_000;

/** Validates that a URL or relative path uses a safe scheme. */
export function isSafeUrl(val: string): boolean {
  const s = val.trim();
  if (!s) return true;
  if (s.length > 2048) return false;
  // Disallow control characters and whitespace tricks before scheme check
  if (/[\u0000-\u001f\u007f]/.test(s)) return false;
  if (s.startsWith("/")) {
    // Disallow protocol-relative URLs like //evil.example
    return !s.startsWith("//");
  }
  const lower = s.toLowerCase();
  if (
    lower.startsWith("https://") ||
    lower.startsWith("http://") ||
    lower.startsWith("mailto:") ||
    lower.startsWith("tel:")
  ) {
    return true;
  }
  return false;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function parseSafeDate(raw: unknown): { ok: true; value?: string } | { ok: false; error: string } {
  if (raw === undefined || raw === null) return { ok: true, value: undefined };
  if (typeof raw !== "string") return { ok: false, error: "فرمت تاریخ نامعتبر است." };
  const s = raw.trim();
  if (!s) return { ok: true, value: undefined };
  if (s.toLowerCase() === "null" || s.toLowerCase() === "invalid date") {
    return { ok: false, error: "فرمت تاریخ نامعتبر است." };
  }
  const ms = Date.parse(s);
  if (Number.isNaN(ms)) {
    return { ok: false, error: "فرمت تاریخ نامعتبر است." };
  }
  return { ok: true, value: new Date(ms).toISOString() };
}

export function validateItemPayload(
  collection: CollectionKey,
  raw: Record<string, unknown>,
  mode: "create" | "patch",
): { ok: true; data: ValidatedItemInput } | { ok: false; error: string } {
  const meta = COLLECTION_MAP.get(collection);
  if (!meta) return { ok: false, error: "کالکشن معتبر نیست." };

  const out: ValidatedItemInput = {};

  // title
  if (mode === "create" || raw.title !== undefined) {
    if (typeof raw.title !== "string") {
      return { ok: false, error: "عنوان الزامی است." };
    }
    const title = raw.title.trim();
    if (!title) {
      return { ok: false, error: "عنوان الزامی است." };
    }
    if (title.length > 240) {
      return { ok: false, error: "عنوان نباید بیشتر از ۲۴۰ کاراکتر باشد." };
    }
    out.title = title;
  }

  // slug
  if (raw.slug !== undefined) {
    if (raw.slug === null) {
      out.slug = null;
    } else if (typeof raw.slug === "string") {
      const s = raw.slug.trim();
      if (s.length > 160) return { ok: false, error: "شناسه/شماره نباید بیشتر از ۱۶۰ کاراکتر باشد." };
      out.slug = s || null;
    } else {
      return { ok: false, error: "شناسه/شماره باید رشته متنی باشد." };
    }
  }

  // subtitle
  if (raw.subtitle !== undefined) {
    if (raw.subtitle === null) {
      out.subtitle = null;
    } else if (typeof raw.subtitle === "string") {
      const s = raw.subtitle.trim();
      if (s.length > 300) return { ok: false, error: "زیرعنوان نباید بیشتر از ۳۰۰ کاراکتر باشد." };
      out.subtitle = s || null;
    } else {
      return { ok: false, error: "زیرعنوان باید رشته متنی باشد." };
    }
  }

  // summary
  if (raw.summary !== undefined) {
    if (raw.summary === null) {
      out.summary = null;
    } else if (typeof raw.summary === "string") {
      const s = raw.summary.trim();
      if (s.length > 4000) return { ok: false, error: "خلاصه نباید بیشتر از ۴۰۰۰ کاراکتر باشد." };
      out.summary = s || null;
    } else {
      return { ok: false, error: "خلاصه باید رشته متنی باشد." };
    }
  }

  // image
  if (raw.image !== undefined) {
    if (raw.image === null) {
      out.image = null;
    } else if (typeof raw.image === "string") {
      const s = raw.image.trim();
      if (s.length > 1000) return { ok: false, error: "نشانی تصویر بیش از حد طولانی است." };
      if (s && !isSafeUrl(s)) {
        return { ok: false, error: "نشانی تصویر معتبر یا امن نیست." };
      }
      out.image = s || null;
    } else {
      return { ok: false, error: "نشانی تصویر باید رشته متنی باشد." };
    }
  }

  // status
  if (raw.status !== undefined) {
    const allowedStatuses = new Set(meta.statuses.map((s) => s.value));
    if (typeof raw.status !== "string" || !allowedStatuses.has(raw.status)) {
      return { ok: false, error: "وضعیت انتخاب‌شده برای این بخش معتبر نیست." };
    }
    out.status = raw.status;
  }

  // priority
  if (raw.priority !== undefined) {
    const num = typeof raw.priority === "number" ? raw.priority : Number(raw.priority);
    if (
      raw.priority === null ||
      raw.priority === "" ||
      typeof raw.priority === "boolean" ||
      !Number.isFinite(num) ||
      !Number.isInteger(num) ||
      num < -10000 ||
      num > 100000
    ) {
      return { ok: false, error: "ترتیب/اولویت باید یک عدد صحیح بین -۱۰۰۰۰ تا ۱۰۰۰۰۰ باشد." };
    }
    out.priority = num;
  }

  // isFeatured
  if (raw.isFeatured !== undefined) {
    if (typeof raw.isFeatured !== "boolean") {
      return { ok: false, error: "فیلد نمایش ویژه باید منطقی (true/false) باشد." };
    }
    out.isFeatured = raw.isFeatured;
  }

  // createdAt
  if (raw.createdAt !== undefined) {
    const dt = parseSafeDate(raw.createdAt);
    if (!dt.ok) return dt;
    if (dt.value !== undefined) out.createdAt = dt.value;
  }

  // body
  if (raw.body !== undefined) {
    if (!isPlainObject(raw.body)) {
      return { ok: false, error: "ساختار فیلد body نامعتبر است." };
    }
    const allowedBodyFields = new Map(
      meta.fields.filter((f) => f.target === "body").map((f) => [f.key, f]),
    );
    const cleanedBody: Record<string, unknown> = {};

    for (const [k, v] of Object.entries(raw.body)) {
      const def = allowedBodyFields.get(k);
      if (!def) {
        // Ignore unknown extra keys safely instead of storing arbitrary data
        continue;
      }
      if (v === undefined) continue;

      switch (def.type) {
        case "lines": {
          if (v === null) {
            cleanedBody[k] = [];
            break;
          }
          if (!Array.isArray(v) || v.length > 200) {
            return { ok: false, error: `فیلد «${def.label}» باید آرایه‌ای با حداکثر ۲۰۰ سطر باشد.` };
          }
          const lines: string[] = [];
          for (const item of v) {
            if (typeof item !== "string" || item.length > 1000) {
              return { ok: false, error: `مقدار سطرهای فیلد «${def.label}» نامعتبر است.` };
            }
            lines.push(item);
          }
          cleanedBody[k] = lines;
          break;
        }
        case "number": {
          if (v === null || v === "") {
            cleanedBody[k] = null;
            break;
          }
          const num = typeof v === "number" ? v : Number(v);
          if (typeof v === "boolean" || !Number.isFinite(num)) {
            return { ok: false, error: `فیلد «${def.label}» باید عددی معتبر باشد.` };
          }
          cleanedBody[k] = num;
          break;
        }
        case "boolean": {
          if (typeof v !== "boolean") {
            return { ok: false, error: `فیلد «${def.label}» باید منطقی (true/false) باشد.` };
          }
          cleanedBody[k] = v;
          break;
        }
        case "select": {
          if (v === null || v === "") {
            cleanedBody[k] = "";
            break;
          }
          const allowed = new Set((def.options ?? []).map((o) => o.value));
          if (typeof v !== "string" || (allowed.size > 0 && !allowed.has(v))) {
            return { ok: false, error: `مقدار انتخاب‌شده برای «${def.label}» معتبر نیست.` };
          }
          cleanedBody[k] = v;
          break;
        }
        case "date": {
          if (v === null || v === "") {
            cleanedBody[k] = null;
            break;
          }
          const dt = parseSafeDate(v);
          if (!dt.ok) return { ok: false, error: `تاریخ فیلد «${def.label}» معتبر نیست.` };
          cleanedBody[k] = dt.value ?? null;
          break;
        }
        case "json": {
          if (v === null) {
            cleanedBody[k] = null;
            break;
          }
          let serialized = "";
          try {
            serialized = JSON.stringify(v);
          } catch {
            return { ok: false, error: `ساختار JSON فیلد «${def.label}» نامعتبر است.` };
          }
          if (serialized.length > 100_000) {
            return { ok: false, error: `حجم داده JSON فیلد «${def.label}» بیش از حد مجاز است.` };
          }
          cleanedBody[k] = v;
          break;
        }
        case "file":
        case "image": {
          if (v === null) {
            cleanedBody[k] = "";
            break;
          }
          if (typeof v !== "string" || v.length > 2048 || !isSafeUrl(v)) {
            return { ok: false, error: `نشانی فایل/تصویر در فیلد «${def.label}» معتبر نیست.` };
          }
          cleanedBody[k] = v.trim();
          break;
        }
        case "text":
        case "textarea":
        default: {
          if (v === null) {
            cleanedBody[k] = "";
            break;
          }
          if (typeof v !== "string") {
            return { ok: false, error: `مقدار فیلد «${def.label}» باید متنی باشد.` };
          }
          const maxLen = k === "content" ? 50_000 : def.type === "textarea" ? 10_000 : 2000;
          if (v.length > maxLen) {
            return { ok: false, error: `متن فیلد «${def.label}» بیش از حد مجاز است.` };
          }
          if ((k === "link" || k === "href") && v.trim() && !isSafeUrl(v)) {
            return { ok: false, error: `لینک واردشده در فیلد «${def.label}» معتبر یا امن نیست.` };
          }
          cleanedBody[k] = v;
          break;
        }
      }
    }

    const totalBytes = Buffer.byteLength(JSON.stringify(cleanedBody), "utf8");
    if (totalBytes > MAX_BODY_JSON_BYTES) {
      return { ok: false, error: "حجم کل اطلاعات محتوایی بیش از سقف مجاز است." };
    }
    out.body = cleanedBody;
  }

  return { ok: true, data: out };
}

function validateLinkArray(items: unknown, label: string): string | null {
  if (items === undefined) return null;
  if (!Array.isArray(items) || items.length > 100) {
    return `فهرست «${label}» نامعتبر است.`;
  }
  for (const item of items) {
    if (!isPlainObject(item)) return `آیتم نامعتبر در «${label}».`;
    if (typeof item.title !== "string" || item.title.length > 200) {
      return `عنوان نامعتبر در «${label}».`;
    }
    if (item.href !== undefined && (typeof item.href !== "string" || !isSafeUrl(item.href))) {
      return `لینک نامعتبر یا ناامن در «${label}».`;
    }
  }
  return null;
}

export function validateSettingPayload(
  key: string,
  value: unknown,
): { ok: true; value: unknown } | { ok: false; error: string } {
  if (!Object.hasOwn(SETTING_LABELS, key)) {
    return { ok: false, error: "کلید تنظیم معتبر نیست." };
  }
  let serialized = "";
  try {
    serialized = JSON.stringify(value);
  } catch {
    return { ok: false, error: "مقدار JSON قابل پردازش نیست." };
  }
  if (!serialized) {
    return { ok: false, error: "مقدار تنظیم ارسال نشده است." };
  }
  if (Buffer.byteLength(serialized, "utf8") > MAX_SETTING_JSON_BYTES) {
    return { ok: false, error: "حجم اطلاعات تنظیمات بیش از سقف مجاز (۲۰۰ کیلوبایت) است." };
  }

  if (key === "nav") {
    if (!Array.isArray(value) || value.length > 50) {
      return { ok: false, error: "تنظیمات منوی ناوبری باید یک آرایه معتبر باشد." };
    }
    for (const item of value) {
      if (!isPlainObject(item)) {
        return { ok: false, error: "آیتم‌های منو باید ساختار شیء (Object) داشته باشند." };
      }
      if (typeof item.title !== "string" || item.title.length > 120) {
        return { ok: false, error: "عنوان آیتم منو نامعتبر است." };
      }
      if (item.href !== undefined && (typeof item.href !== "string" || !isSafeUrl(item.href))) {
        return { ok: false, error: "لینک آیتم منو معتبر یا امن نیست." };
      }
      if (item.children !== undefined) {
        const kidErr = validateLinkArray(item.children, "زیرمنو");
        if (kidErr) return { ok: false, error: kidErr };
      }
    }
    return { ok: true, value };
  }

  if (!isPlainObject(value)) {
    return { ok: false, error: "ساختار این بخش از تنظیمات باید شیء JSON (Object) باشد." };
  }

  if (key === "footer") {
    const qErr = validateLinkArray(value.quickLinks, "دسترسی سریع فوتر");
    if (qErr) return { ok: false, error: qErr };
    const rErr = validateLinkArray(value.relatedLinks, "لینک‌های مرتبط فوتر");
    if (rErr) return { ok: false, error: rErr };
  }

  if (key === "page_headers") {
    for (const [entryKey, entry] of Object.entries(value)) {
      if (isPlainObject(entry) && typeof entry.image === "string" && !isSafeUrl(entry.image)) {
        return { ok: false, error: `نشانی تصویر بنر «${entryKey}» معتبر یا امن نیست.` };
      }
    }
  }

  return { ok: true, value };
}
