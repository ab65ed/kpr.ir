"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { PAGE_HEADER_DEFAULTS, PAGE_HEADER_LABELS, type PageHeadersMap } from "@/lib/page-headers";

type NavChild = { title: string; href: string };
type NavItem = { title: string; href: string; children?: NavChild[] };
type LinkItem = { title: string; href: string };

function safeParse<T>(raw: string, fallback: T): T {
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function LinesField({
  label,
  value,
  onChange,
  rows = 4,
}: {
  label: string;
  value: string[];
  onChange: (next: string[]) => void;
  rows?: number;
}) {
  return (
    <label className="kprc-adm-field">
      <span>{label} <em className="kprc-adm-hint">(هر خط یک مورد)</em></span>
      <textarea
        className="kprc-adm-textarea"
        rows={rows}
        value={(value ?? []).join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n"))}
      />
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  dir = "rtl",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  dir?: "rtl" | "ltr";
  placeholder?: string;
}) {
  return (
    <label className="kprc-adm-field">
      <span>{label}</span>
      <input
        type="text"
        className="kprc-adm-input"
        dir={dir}
        placeholder={placeholder}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  rows?: number;
}) {
  return (
    <label className="kprc-adm-field">
      <span>{label}</span>
      <textarea
        className="kprc-adm-textarea"
        rows={rows}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function LinkListEditor({
  title,
  items,
  onChange,
}: {
  title: string;
  items: LinkItem[];
  onChange: (next: LinkItem[]) => void;
}) {
  const list = Array.isArray(items) ? items : [];
  const update = (idx: number, patch: Partial<LinkItem>) =>
    onChange(list.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  const remove = (idx: number) => onChange(list.filter((_, i) => i !== idx));
  const add = () => onChange([...list, { title: "", href: "/" }]);

  return (
    <div className="kprc-adm-subbox">
      <div className="kprc-adm-subbox-head">
        <strong>{title}</strong>
        <button type="button" className="kprc-adm-act-btn" onClick={add}>
          <Icon name="plusCircle" className="w-4 h-4" />
          <span>افزودن لینک</span>
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {list.map((it, idx) => (
          <div key={idx} className="kprc-adm-inline-row">
            <input
              type="text"
              className="kprc-adm-input"
              placeholder="عنوان لینک"
              value={it.title}
              onChange={(e) => update(idx, { title: e.target.value })}
            />
            <input
              type="text"
              className="kprc-adm-input"
              dir="ltr"
              placeholder="/path"
              value={it.href}
              onChange={(e) => update(idx, { href: e.target.value })}
            />
            <button
              type="button"
              className="kprc-adm-icon-btn is-danger"
              aria-label="حذف لینک"
              onClick={() => remove(idx)}
            >
              <Icon name="trash" className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SettingsFormEditor({
  settingKey,
  settingLabel,
  settingJson,
  setSettingJson,
  onSave,
  saving,
  canEdit,
  jsonValid,
  jsonError,
  onFormat,
  onCopy,
  copied,
  loading = false,
  loaded = true,
  loadError,
}: {
  settingKey: string;
  settingLabel: string;
  settingJson: string;
  setSettingJson: (next: string) => void;
  onSave: () => void;
  saving: boolean;
  canEdit: boolean;
  jsonValid: boolean;
  jsonError?: string;
  onFormat: () => void;
  onCopy: () => void;
  copied: boolean;
  loading?: boolean;
  loaded?: boolean;
  loadError?: string;
}) {
  const [rawMode, setRawMode] = useState(false);

  const commit = (next: unknown) => {
    setSettingJson(JSON.stringify(next, null, 2));
  };

  const renderForm = () => {
    if (settingKey === "nav") {
      const items = safeParse<NavItem[]>(settingJson, []);
      if (!Array.isArray(items)) return null;
      const updateItem = (i: number, patch: Partial<NavItem>) =>
        commit(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
      const moveItem = (i: number, dir: -1 | 1) => {
        const j = i + dir;
        if (j < 0 || j >= items.length) return;
        const copy = [...items];
        [copy[i], copy[j]] = [copy[j], copy[i]];
        commit(copy);
      };
      const removeItem = (i: number) => commit(items.filter((_, idx) => idx !== i));
      const addItem = () => commit([...items, { title: "منوی جدید", href: "/" }]);

      return (
        <div className="flex flex-col gap-3">
          {items.map((item, i) => (
            <div key={i} className="kprc-adm-subbox">
              <div className="kprc-adm-inline-row">
                <input
                  type="text"
                  className="kprc-adm-input"
                  placeholder="عنوان منو"
                  value={item.title ?? ""}
                  onChange={(e) => updateItem(i, { title: e.target.value })}
                />
                <input
                  type="text"
                  className="kprc-adm-input"
                  dir="ltr"
                  placeholder="/about/introduce"
                  value={item.href ?? ""}
                  onChange={(e) => updateItem(i, { href: e.target.value })}
                />
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    className="kprc-adm-icon-btn"
                    aria-label="بالا"
                    disabled={i === 0}
                    onClick={() => moveItem(i, -1)}
                  >
                    <Icon name="chevronUp" className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    className="kprc-adm-icon-btn"
                    aria-label="پایین"
                    disabled={i === items.length - 1}
                    onClick={() => moveItem(i, 1)}
                  >
                    <Icon name="chevronDown" className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    className="kprc-adm-icon-btn is-danger"
                    aria-label="حذف منو"
                    onClick={() => removeItem(i)}
                  >
                    <Icon name="trash" className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="kprc-adm-nested-links">
                {(item.children ?? []).map((ch, ci) => (
                  <div key={ci} className="kprc-adm-inline-row">
                    <input
                      type="text"
                      className="kprc-adm-input"
                      placeholder="زیرمنو"
                      value={ch.title ?? ""}
                      onChange={(e) => {
                        const kids = [...(item.children ?? [])];
                        kids[ci] = { ...ch, title: e.target.value };
                        updateItem(i, { children: kids });
                      }}
                    />
                    <input
                      type="text"
                      className="kprc-adm-input"
                      dir="ltr"
                      placeholder="/sub-path"
                      value={ch.href ?? ""}
                      onChange={(e) => {
                        const kids = [...(item.children ?? [])];
                        kids[ci] = { ...ch, href: e.target.value };
                        updateItem(i, { children: kids });
                      }}
                    />
                    <button
                      type="button"
                      className="kprc-adm-icon-btn is-danger"
                      aria-label="حذف زیرمنو"
                      onClick={() => {
                        const kids = (item.children ?? []).filter((_, idx) => idx !== ci);
                        updateItem(i, { children: kids.length ? kids : undefined });
                      }}
                    >
                      <Icon name="trash" className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="kprc-adm-act-btn self-start"
                  onClick={() =>
                    updateItem(i, {
                      children: [...(item.children ?? []), { title: "زیرمنو جدید", href: "/" }],
                    })
                  }
                >
                  <Icon name="plusCircle" className="w-4 h-4" />
                  <span>افزودن زیرمنو</span>
                </button>
              </div>
            </div>
          ))}
          <button type="button" className="kprc-adm-act-btn self-start" onClick={addItem}>
            <Icon name="plusCircle" className="w-4 h-4" />
            <span>افزودن آیتم اصلی منو</span>
          </button>
        </div>
      );
    }

    if (settingKey === "footer") {
      const obj = safeParse<Record<string, unknown>>(settingJson, {});
      const set = (k: string, v: unknown) => commit({ ...obj, [k]: v });
      return (
        <div className="flex flex-col gap-4">
          <div className="kprc-adm-form-grid">
            <TextField label="شماره تلفن خط مستقیم" dir="ltr" value={String(obj.phones ?? "")} onChange={(v) => set("phones", v)} />
            <TextField label="پست الکترونیک رسمی" dir="ltr" value={String(obj.email ?? "")} onChange={(v) => set("email", v)} />
            <TextField label="مختصات جغرافیایی" dir="ltr" value={String(obj.location ?? "")} onChange={(v) => set("location", v)} />
          </div>
          <TextAreaField label="متن معرفی کوتاه در فوتر" rows={3} value={String(obj.aboutText ?? "")} onChange={(v) => set("aboutText", v)} />
          <div className="kprc-adm-form-grid">
            <TextAreaField label="آدرس دفتر مرکزی" rows={2} value={String(obj.firstAddress ?? "")} onChange={(v) => set("firstAddress", v)} />
            <TextAreaField label="آدرس مجتمع عملیاتی" rows={2} value={String(obj.secondAddress ?? "")} onChange={(v) => set("secondAddress", v)} />
          </div>
          <LinkListEditor title="لینک‌های دسترسی سریع" items={(obj.quickLinks as LinkItem[]) ?? []} onChange={(v) => set("quickLinks", v)} />
          <LinkListEditor title="لینک‌های مفید" items={(obj.usefulLinks as LinkItem[]) ?? []} onChange={(v) => set("usefulLinks", v)} />
        </div>
      );
    }

    if (settingKey === "contact") {
      const obj = safeParse<Record<string, unknown>>(settingJson, {});
      const set = (k: string, v: unknown) => commit({ ...obj, [k]: v });
      return (
        <div className="flex flex-col gap-4">
          <div className="kprc-adm-form-grid">
            <TextField label="پست الکترونیک رسمی" dir="ltr" value={String(obj.email ?? "")} onChange={(v) => set("email", v)} />
            <TextField label="مختصات نقشه (lat,lng)" dir="ltr" value={String(obj.projectLocation ?? "")} onChange={(v) => set("projectLocation", v)} />
            <TextField label="ساعات کاری" value={String(obj.workingHours ?? "")} onChange={(v) => set("workingHours", v)} />
          </div>
          <LinesField label="شماره‌های تلفن تماس" rows={3} value={Array.isArray(obj.phones) ? (obj.phones as string[]) : []} onChange={(v) => set("phones", v.map((s) => s.trim()).filter(Boolean))} />
          <TextAreaField label="نشانی دفتر مرکزی" rows={2} value={String(obj.address ?? "")} onChange={(v) => set("address", v)} />
          <TextAreaField label="نشانی مجتمع عملیاتی" rows={2} value={String(obj.projectAddress ?? "")} onChange={(v) => set("projectAddress", v)} />
        </div>
      );
    }

    if (settingKey === "page_headers") {
      const obj = safeParse<PageHeadersMap>(settingJson, PAGE_HEADER_DEFAULTS);
      const setTop = (k: keyof PageHeadersMap, v: string) => commit({ ...obj, [k]: v });
      const setPage = (k: keyof PageHeadersMap, field: string, v: string) => {
        const cur = (obj[k] && typeof obj[k] === "object" ? obj[k] : PAGE_HEADER_DEFAULTS[k]) as Record<string, unknown>;
        commit({ ...obj, [k]: { ...cur, [field]: v } });
      };
      return (
        <div className="flex flex-col gap-4">
          <div className="kprc-adm-subbox">
            <div className="kprc-adm-subbox-head"><strong>عناوین سکشن‌های صفحه اصلی</strong></div>
            <div className="kprc-adm-form-grid">
              <TextField label="تیتر انگلیسی اخبار" dir="ltr" value={String(obj.homeNewsEn ?? PAGE_HEADER_DEFAULTS.homeNewsEn)} onChange={(v) => setTop("homeNewsEn", v)} />
              <TextField label="تیتر فارسی اخبار" value={String(obj.homeNewsTitle ?? PAGE_HEADER_DEFAULTS.homeNewsTitle)} onChange={(v) => setTop("homeNewsTitle", v)} />
              <TextField label="تیتر انگلیسی اطلاعیه‌ها" dir="ltr" value={String(obj.homeAnnEn ?? PAGE_HEADER_DEFAULTS.homeAnnEn)} onChange={(v) => setTop("homeAnnEn", v)} />
              <TextField label="تیتر فارسی اطلاعیه‌ها" value={String(obj.homeAnnTitle ?? PAGE_HEADER_DEFAULTS.homeAnnTitle)} onChange={(v) => setTop("homeAnnTitle", v)} />
            </div>
          </div>

          {PAGE_HEADER_LABELS.map(({ key, label }) => {
            const entry = (obj[key] && typeof obj[key] === "object" ? obj[key] : PAGE_HEADER_DEFAULTS[key]) as {
              title: string;
              subtitle?: string;
              en?: string;
              image?: string;
              sectionTitle?: string;
            };
            const hasSection = "sectionTitle" in PAGE_HEADER_DEFAULTS[key];
            return (
              <div key={key} className="kprc-adm-subbox">
                <div className="kprc-adm-subbox-head"><strong>{label}</strong></div>
                <div className="kprc-adm-form-grid">
                  <TextField label="عنوان اصلی (Hero Title)" value={entry.title ?? ""} onChange={(v) => setPage(key, "title", v)} />
                  <TextField label="برچسب انگلیسی (EN)" dir="ltr" value={entry.en ?? ""} onChange={(v) => setPage(key, "en", v)} />
                  <TextField label="مسیر تصویر بنر" dir="ltr" value={entry.image ?? ""} onChange={(v) => setPage(key, "image", v)} />
                  {hasSection ? (
                    <TextField label="تیتر سکشن داخلی" value={entry.sectionTitle ?? ""} onChange={(v) => setPage(key, "sectionTitle", v)} />
                  ) : null}
                </div>
                <TextAreaField label="زیرعنوان (Subtitle)" rows={2} value={entry.subtitle ?? ""} onChange={(v) => setPage(key, "subtitle", v)} />
              </div>
            );
          })}
        </div>
      );
    }

    if (settingKey === "manager_note") {
      const obj = safeParse<Record<string, unknown>>(settingJson, {});
      const set = (k: string, v: unknown) => commit({ ...obj, [k]: v });
      return (
        <div className="flex flex-col gap-4">
          <div className="kprc-adm-form-grid">
            <TextField label="نام کامل مدیرعامل" value={String(obj.fullName ?? "")} onChange={(v) => set("fullName", v)} />
            <TextField label="نام کوتاه امضا" value={String(obj.shortName ?? "")} onChange={(v) => set("shortName", v)} />
            <TextField label="سمت سازمانی" value={String(obj.role ?? "")} onChange={(v) => set("role", v)} />
            <TextField label="تصویر بنر" dir="ltr" value={String(obj.heroImage ?? "")} onChange={(v) => set("heroImage", v)} />
            <TextField label="تصویر پرتره" dir="ltr" value={String(obj.portraitImage ?? "")} onChange={(v) => set("portraitImage", v)} />
          </div>
          <TextAreaField label="نقل‌قول برجسته (Pullquote)" rows={2} value={String(obj.pullquote ?? "")} onChange={(v) => set("pullquote", v)} />
          <LinesField label="برچسب‌های کلیدی" rows={2} value={(obj.tags as string[]) ?? []} onChange={(v) => set("tags", v.map((s) => s.trim()).filter(Boolean))} />
          <TextAreaField label="جمله آغازین" rows={2} value={String(obj.lead ?? "")} onChange={(v) => set("lead", v)} />
          <LinesField label="پاراگراف‌های اصلی نامه" rows={5} value={(obj.paragraphs as string[]) ?? []} onChange={(v) => set("paragraphs", v)} />
          <TextAreaField label="متن قدردانی" rows={2} value={String(obj.gratitudeText ?? "")} onChange={(v) => set("gratitudeText", v)} />
          <LinesField label="شرکت‌های همکار و گروه" rows={3} value={(obj.groupCompanies as string[]) ?? []} onChange={(v) => set("groupCompanies", v.map((s) => s.trim()).filter(Boolean))} />
          <TextAreaField label="پیام تأکیدی" rows={2} value={String(obj.highlight ?? "")} onChange={(v) => set("highlight", v)} />
          <TextAreaField label="جمله پایانی" rows={2} value={String(obj.closing ?? "")} onChange={(v) => set("closing", v)} />
        </div>
      );
    }

    if (settingKey === "introduce_overview") {
      const obj = safeParse<Record<string, unknown>>(settingJson, {});
      const set = (k: string, v: unknown) => commit({ ...obj, [k]: v });
      return (
        <div className="flex flex-col gap-4">
          <div className="kprc-adm-form-grid">
            <TextField label="زیرعنوان معرفی" value={String(obj.subtitle ?? "")} onChange={(v) => set("subtitle", v)} />
            <TextField label="عنوان موقعیت" value={String(obj.locationTitle ?? "")} onChange={(v) => set("locationTitle", v)} />
            <TextField label="زیرعنوان موقعیت" value={String(obj.locationSub ?? "")} onChange={(v) => set("locationSub", v)} />
            <TextField label="آمار ظرفیت خوراک" value={String(obj.feedstockStat ?? "")} onChange={(v) => set("feedstockStat", v)} />
            <TextField label="واحد ظرفیت" value={String(obj.feedstockUnit ?? "")} onChange={(v) => set("feedstockUnit", v)} />
            <TextField label="تصویر بنر" dir="ltr" value={String(obj.heroImage ?? "")} onChange={(v) => set("heroImage", v)} />
            <TextField label="تصویر معرفی" dir="ltr" value={String(obj.aboutImage ?? "")} onChange={(v) => set("aboutImage", v)} />
            <TextField label="تصویر صادرات" dir="ltr" value={String(obj.exportImage ?? "")} onChange={(v) => set("exportImage", v)} />
            <TextField label="نمودار زنجیره ارزش" dir="ltr" value={String(obj.valueChainImage ?? "")} onChange={(v) => set("valueChainImage", v)} />
            <TextField label="تصویر شرکت‌های همکار" dir="ltr" value={String(obj.companiesImage ?? "")} onChange={(v) => set("companiesImage", v)} />
          </div>
          <TextAreaField label="متن مقدمه برجسته" rows={2} value={String(obj.lead ?? "")} onChange={(v) => set("lead", v)} />
          <LinesField label="پاراگراف‌های معرفی" rows={4} value={(obj.paragraphs as string[]) ?? []} onChange={(v) => set("paragraphs", v)} />
          <TextAreaField label="توضیح ظرفیت خوراک" rows={2} value={String(obj.feedstockText ?? "")} onChange={(v) => set("feedstockText", v)} />
          <TextAreaField label="توضیح صادرات" rows={2} value={String(obj.exportText ?? "")} onChange={(v) => set("exportText", v)} />
        </div>
      );
    }

    if (settingKey === "routing_overview") {
      const obj = safeParse<Record<string, unknown>>(settingJson, {});
      const set = (k: string, v: unknown) => commit({ ...obj, [k]: v });
      return (
        <div className="flex flex-col gap-4">
          <div className="kprc-adm-form-grid">
            <TextField label="تصویر بنر" dir="ltr" value={String(obj.heroImage ?? "")} onChange={(v) => set("heroImage", v)} />
            <TextField label="زیرعنوان بنر" value={String(obj.heroSubtitle ?? "")} onChange={(v) => set("heroSubtitle", v)} />
            <TextField label="برچسب چشم‌انداز" value={String(obj.visionPill ?? "")} onChange={(v) => set("visionPill", v)} />
            <TextField label="عنوان مأموریت" value={String(obj.missionTitle ?? "")} onChange={(v) => set("missionTitle", v)} />
            <TextField label="تصویر مأموریت" dir="ltr" value={String(obj.missionImage ?? "")} onChange={(v) => set("missionImage", v)} />
          </div>
          <TextAreaField label="متن چشم‌انداز" rows={2} value={String(obj.visionTitle ?? "")} onChange={(v) => set("visionTitle", v)} />
          <TextAreaField label="متن مأموریت" rows={3} value={String(obj.missionText ?? "")} onChange={(v) => set("missionText", v)} />
        </div>
      );
    }

    if (settingKey === "social_framework") {
      const obj = safeParse<Record<string, unknown>>(settingJson, {});
      const set = (k: string, v: unknown) => commit({ ...obj, [k]: v });
      return (
        <div className="flex flex-col gap-4">
          <div className="kprc-adm-form-grid">
            <TextField label="تصویر بنر" dir="ltr" value={String(obj.heroImage ?? "")} onChange={(v) => set("heroImage", v)} />
            <TextField label="عنوان اصلی" value={String(obj.heading ?? "")} onChange={(v) => set("heading", v)} />
            <TextField label="نشان منشور" dir="ltr" value={String(obj.charterBadge ?? "")} onChange={(v) => set("charterBadge", v)} />
            <TextField label="عنوان منشور" value={String(obj.charterTitle ?? "")} onChange={(v) => set("charterTitle", v)} />
          </div>
          <LinesField label="پاراگراف‌های نظام‌نامه" rows={4} value={(obj.paragraphs as string[]) ?? []} onChange={(v) => set("paragraphs", v)} />
          <TextAreaField label="متن منشور" rows={3} value={String(obj.charterText ?? "")} onChange={(v) => set("charterText", v)} />
        </div>
      );
    }

    if (settingKey === "jobs_intro") {
      const obj = safeParse<Record<string, unknown>>(settingJson, {});
      const set = (k: string, v: unknown) => commit({ ...obj, [k]: v });
      return (
        <div className="flex flex-col gap-4">
          <div className="kprc-adm-form-grid">
            <TextField label="تصویر بنر" dir="ltr" value={String(obj.heroImage ?? "")} onChange={(v) => set("heroImage", v)} />
            <TextField label="تصویر کناری" dir="ltr" value={String(obj.sideImage ?? "")} onChange={(v) => set("sideImage", v)} />
          </div>
          <TextField label="عنوان بخش همکاری" value={String(obj.heading ?? "")} onChange={(v) => set("heading", v)} />
          <TextAreaField label="توضیح بخش همکاری" rows={3} value={String(obj.text ?? "")} onChange={(v) => set("text", v)} />
        </div>
      );
    }

    return null;
  };

  const formContent = renderForm();

  return (
    <div className="kprc-adm-card">
      <div className="kprc-adm-card-head">
        <div>
          <h2>{settingLabel}</h2>
          <p className="kprc-adm-sub">
            {canEdit
              ? "ویرایش فرم‌محور — تغییرات پس از ذخیره بلافاصله روی سایت زنده اعمال می‌شوند"
              : "حالت فقط مشاهده (نقش کاربری شما اجازه ویرایش تنظیمات ندارد)"}
          </p>
        </div>
        <div className="kprc-adm-row-acts">
          {formContent ? (
            <button
              type="button"
              className="kprc-adm-act-btn"
              onClick={() => setRawMode((v) => !v)}
            >
              {rawMode ? "نمای فرم" : "حالت JSON پیشرفته"}
            </button>
          ) : null}
          {rawMode ? (
            <button type="button" className="kprc-adm-act-btn" disabled={!jsonValid} onClick={onFormat}>
              مرتب‌سازی
            </button>
          ) : null}
          <button type="button" className="kprc-adm-act-btn" disabled={!loaded || Boolean(loadError)} onClick={onCopy}>
            <Icon name={copied ? "check" : "copy"} className="w-3.5 h-3.5" />
            <span>{copied ? "کپی شد" : "کپی"}</span>
          </button>
          {canEdit ? (
            <button
              type="button"
              className="kprc-adm-btn-primary"
              disabled={saving || loading || !loaded || Boolean(loadError) || !jsonValid}
              onClick={onSave}
            >
              {saving ? "در حال ذخیره" : "ذخیره تغییرات"}
            </button>
          ) : null}
        </div>
      </div>

      {loadError ? (
        <div className="kprc-adm-pad">
          <div className="kprc-adm-alert" role="alert">
            {loadError}
          </div>
        </div>
      ) : !loaded || loading ? (
        <div className="kprc-adm-empty">
          <p>در حال دریافت تنظیمات از پایگاه داده...</p>
        </div>
      ) : (
        <>
          {!jsonValid ? (
            <div className="kprc-adm-json-status-bar">
              <span className="kprc-adm-status is-warn">
                <span className="kprc-adm-dot" aria-hidden="true" />
                خطای نحوی JSON
              </span>
              <bdi dir="ltr" className="kprc-adm-json-err">{jsonError}</bdi>
            </div>
          ) : null}

          <div className="kprc-adm-pad">
            {rawMode || !formContent ? (
              <textarea
                className={`kprc-adm-json${jsonValid ? "" : " is-invalid"}`}
                dir="ltr"
                rows={20}
                spellCheck={false}
                readOnly={!canEdit}
                value={settingJson}
                onChange={(e) => setSettingJson(e.target.value)}
              />
            ) : (
              <fieldset disabled={!canEdit} className="border-0 p-0 m-0">
                {formContent}
              </fieldset>
            )}
          </div>
        </>
      )}
    </div>
  );
}
