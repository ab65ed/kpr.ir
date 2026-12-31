"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import {
  COLLECTIONS,
  FORM_TYPE_LABELS,
  SETTING_LABELS,
  type CollectionKey,
} from "@/lib/cms/collections";
import {
  ALL_SETTING_KEYS,
  ALL_SUBMISSION_TYPES,
  createEmptyPermissions,
  summarizePermissions,
  type AccessLevel,
  type MediaAccess,
  type RoleDefinition,
  type RolePermissions,
  type SubmissionType,
  type TrashAccess,
} from "@/lib/cms/permissions";
import { GROUP_LABELS, faNum } from "./types";

const ACCESS_OPTIONS: { value: AccessLevel; label: string }[] = [
  { value: "none", label: "عدم دسترسی" },
  { value: "view", label: "مشاهده" },
  { value: "manage", label: "مدیریت کامل" },
];

const MEDIA_OPTIONS: { value: MediaAccess; label: string }[] = [
  { value: "none", label: "عدم دسترسی" },
  { value: "view", label: "مشاهده" },
  { value: "upload", label: "آپلود" },
  { value: "manage", label: "مدیریت و حذف" },
];

const TRASH_OPTIONS: { value: TrashAccess; label: string }[] = [
  { value: "none", label: "عدم دسترسی" },
  { value: "view", label: "مشاهده" },
  { value: "restore", label: "بازیابی" },
  { value: "purge", label: "حذف دائم" },
];

function clonePerms(p: RolePermissions): RolePermissions {
  return {
    isSuperAdmin: Boolean(p.isSuperAdmin),
    collections: { ...p.collections },
    settings: { ...p.settings },
    submissions: { ...p.submissions },
    media: p.media,
    trash: p.trash,
    audit: Boolean(p.audit),
    manageUsers: Boolean(p.manageUsers),
    manageRoles: Boolean(p.manageRoles),
  };
}

function SegmentedAccess({
  value,
  disabled,
  ariaLabel,
  onChange,
}: {
  value: AccessLevel;
  disabled?: boolean;
  ariaLabel: string;
  onChange: (next: AccessLevel) => void;
}) {
  return (
    <div className="kprc-adm-seg" role="radiogroup" aria-label={ariaLabel}>
      {ACCESS_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={value === opt.value}
          disabled={disabled}
          className={`kprc-adm-seg-btn is-${opt.value}${value === opt.value ? " is-active" : ""}`}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function RolesPanel({
  onNotify,
  onRefreshOverview,
}: {
  onNotify: (kind: "ok" | "err", msg: string) => void;
  onRefreshOverview: () => void;
}) {
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSlug, setSelectedSlug] = useState<string | "new">("admin");

  // Editor state
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [perms, setPerms] = useState<RolePermissions>(createEmptyPermissions);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [matrixFilter, setMatrixFilter] = useState("");

  // 2-step delete confirmation
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const confirmTimer = useRef<number | null>(null);

  const armDelete = (targetSlug: string) => {
    setConfirmDelete(targetSlug);
    if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
    confirmTimer.current = window.setTimeout(() => setConfirmDelete(null), 4000);
  };

  useEffect(() => {
    return () => {
      if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
    };
  }, []);

  const populateFromRole = useCallback((r: RoleDefinition) => {
    setSelectedSlug(r.slug);
    setSlug(r.slug);
    setName(r.name);
    setDescription(r.description);
    setPerms(clonePerms(r.permissions));
    setDirty(false);
    setConfirmDelete(null);
  }, []);

  const loadRoles = useCallback(
    async (preferSlug?: string) => {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/roles");
        const json = (await res.json().catch(() => ({}))) as {
          data?: RoleDefinition[];
          error?: string;
        };
        if (!res.ok || !json.data) {
          onNotify("err", json.error || "خطا در دریافت لیست نقش‌ها");
          return;
        }
        setRoles(json.data);
        const target =
          (preferSlug ? json.data.find((r) => r.slug === preferSlug) : null) ??
          json.data.find((r) => r.slug === selectedSlug) ??
          json.data[0];
        if (target && selectedSlug !== "new") {
          populateFromRole(target);
        } else if (preferSlug && target) {
          populateFromRole(target);
        }
      } finally {
        setLoading(false);
      }
    },
    [onNotify, populateFromRole, selectedSlug],
  );

  useEffect(() => {
    loadRoles("admin");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startCreateNew = (cloneFrom?: RoleDefinition) => {
    setSelectedSlug("new");
    setSlug(cloneFrom ? `${cloneFrom.slug}_copy` : "");
    setName(cloneFrom ? `کپی از ${cloneFrom.name}` : "");
    setDescription(cloneFrom ? cloneFrom.description : "");
    if (cloneFrom) {
      const cloned = clonePerms(cloneFrom.permissions);
      cloned.isSuperAdmin = false;
      setPerms(cloned);
    } else {
      setPerms(createEmptyPermissions());
    }
    setDirty(true);
    setConfirmDelete(null);
  };

  const activeRole = useMemo(
    () => (selectedSlug === "new" ? null : roles.find((r) => r.slug === selectedSlug) ?? null),
    [roles, selectedSlug],
  );
  const isLockedAdmin = selectedSlug === "admin";
  const summary = useMemo(() => summarizePermissions(perms), [perms]);

  const setCollectionLevel = (key: CollectionKey, lvl: AccessLevel) => {
    if (isLockedAdmin) return;
    setPerms((prev) => ({
      ...prev,
      isSuperAdmin: false,
      collections: { ...prev.collections, [key]: lvl },
    }));
    setDirty(true);
  };

  const setGroupCollectionsLevel = (group: "content" | "home" | "pages", lvl: AccessLevel) => {
    if (isLockedAdmin) return;
    setPerms((prev) => {
      const nextCols = { ...prev.collections };
      for (const c of COLLECTIONS) {
        if (c.group === group) nextCols[c.key] = lvl;
      }
      return { ...prev, isSuperAdmin: false, collections: nextCols };
    });
    setDirty(true);
  };

  const setSettingLevel = (key: string, lvl: AccessLevel) => {
    if (isLockedAdmin) return;
    setPerms((prev) => ({
      ...prev,
      isSuperAdmin: false,
      settings: { ...prev.settings, [key]: lvl },
    }));
    setDirty(true);
  };

  const setAllSettingsLevel = (lvl: AccessLevel) => {
    if (isLockedAdmin) return;
    setPerms((prev) => {
      const next: Record<string, AccessLevel> = {};
      for (const k of ALL_SETTING_KEYS) next[k] = lvl;
      return { ...prev, isSuperAdmin: false, settings: next };
    });
    setDirty(true);
  };

  const setSubmissionLevel = (type: SubmissionType, lvl: AccessLevel) => {
    if (isLockedAdmin) return;
    setPerms((prev) => ({
      ...prev,
      isSuperAdmin: false,
      submissions: { ...prev.submissions, [type]: lvl },
    }));
    setDirty(true);
  };

  const setAllSubmissionsLevel = (lvl: AccessLevel) => {
    if (isLockedAdmin) return;
    setPerms((prev) => {
      const next: Partial<Record<SubmissionType, AccessLevel>> = {};
      for (const t of ALL_SUBMISSION_TYPES) next[t] = lvl;
      return { ...prev, isSuperAdmin: false, submissions: next };
    });
    setDirty(true);
  };

  const applyPreset = (preset: "empty" | "readonly" | "news_sliders" | "full_editor") => {
    if (isLockedAdmin) return;
    const next = createEmptyPermissions();
    if (preset === "readonly") {
      for (const c of COLLECTIONS) next.collections[c.key] = "view";
      for (const k of ALL_SETTING_KEYS) next.settings[k] = "view";
      for (const t of ALL_SUBMISSION_TYPES) next.submissions[t] = "view";
      next.media = "view";
      next.trash = "view";
      next.audit = true;
    } else if (preset === "news_sliders") {
      next.collections.banners = "manage";
      next.collections.events = "manage";
      next.collections.announcements = "manage";
      next.collections.media = "manage";
      next.media = "upload";
      next.trash = "restore";
    } else if (preset === "full_editor") {
      for (const c of COLLECTIONS) next.collections[c.key] = "manage";
      for (const k of ALL_SETTING_KEYS) next.settings[k] = "manage";
      for (const t of ALL_SUBMISSION_TYPES) next.submissions[t] = "manage";
      next.media = "upload";
      next.trash = "restore";
      next.audit = true;
    }
    setPerms(next);
    setDirty(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedAdmin) return;
    setSaving(true);
    try {
      if (selectedSlug === "new") {
        const res = await fetch("/api/admin/roles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug, name, description, permissions: perms }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          data?: RoleDefinition;
          error?: string;
        };
        if (!res.ok || !json.data) {
          onNotify("err", json.error || "خطا در تعریف نقش جدید");
          return;
        }
        onNotify("ok", `نقش «${json.data.name}» با موفقیت ایجاد شد`);
        setSelectedSlug(json.data.slug);
        await loadRoles(json.data.slug);
        onRefreshOverview();
      } else {
        const res = await fetch(`/api/admin/roles/${encodeURIComponent(selectedSlug)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, description, permissions: perms }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          data?: RoleDefinition;
          error?: string;
        };
        if (!res.ok || !json.data) {
          onNotify("err", json.error || "خطا در ذخیره سطوح دسترسی");
          return;
        }
        onNotify("ok", `دسترسی‌های نقش «${json.data.name}» به‌روزرسانی شد`);
        await loadRoles(json.data.slug);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    if (!activeRole || !activeRole.isSystem || activeRole.slug === "admin") return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/roles/${encodeURIComponent(activeRole.slug)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetToDefault: true }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) return onNotify("err", json.error || "خطا در بازنشانی پیش‌فرض");
      onNotify("ok", `نقش «${activeRole.name}» به تنظیمات پیش‌فرض بازنشانی شد`);
      await loadRoles(activeRole.slug);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeRole || activeRole.isSystem) return;
    if (confirmDelete !== activeRole.slug) {
      armDelete(activeRole.slug);
      return;
    }
    setConfirmDelete(null);
    const res = await fetch(`/api/admin/roles/${encodeURIComponent(activeRole.slug)}`, {
      method: "DELETE",
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return onNotify("err", json.error || "خطا در حذف نقش");
    onNotify("ok", `نقش «${activeRole.name}» حذف شد`);
    setSelectedSlug("admin");
    await loadRoles("admin");
    onRefreshOverview();
  };

  const q = matrixFilter.trim().toLowerCase();
  const filteredGroups = useMemo(
    () =>
      (["content", "home", "pages"] as const).map((grp) => {
        const list = COLLECTIONS.filter(
          (c) =>
            c.group === grp &&
            (!q || c.label.toLowerCase().includes(q) || c.key.toLowerCase().includes(q)),
        );
        return { grp, list };
      }),
    [q],
  );
  const filteredSettings = useMemo(
    () =>
      ALL_SETTING_KEYS.filter(
        (k) => !q || (SETTING_LABELS[k] ?? k).toLowerCase().includes(q) || k.toLowerCase().includes(q),
      ),
    [q],
  );
  const filteredSubmissions = useMemo(
    () =>
      ALL_SUBMISSION_TYPES.filter(
        (t) =>
          !q || (FORM_TYPE_LABELS[t] ?? t).toLowerCase().includes(q) || t.toLowerCase().includes(q),
      ),
    [q],
  );

  return (
    <div className="kprc-adm-roles-layout">
      {/* Roles Directory */}
      <aside className="kprc-adm-card kprc-adm-roles-list-card" aria-label="فهرست نقش‌های تعریف‌شده">
        <div className="kprc-adm-card-head">
          <div>
            <h2>نقش‌های سامانه</h2>
            <p className="kprc-adm-sub">{faNum(roles.length)} نقش فعال</p>
          </div>
          <button
            type="button"
            className="kprc-adm-btn-primary"
            onClick={() => startCreateNew()}
          >
            <Icon name="plusCircle" className="w-4 h-4" />
            <span>نقش جدید</span>
          </button>
        </div>

        <div className="kprc-adm-roles-list">
          {loading && roles.length === 0 ? (
            <div className="kprc-adm-empty">در حال بارگذاری نقش‌ها...</div>
          ) : (
            roles.map((r) => {
              const s = summarizePermissions(r.permissions);
              const isSelected = selectedSlug === r.slug;
              return (
                <button
                  key={r.slug}
                  type="button"
                  className={`kprc-adm-role-item${isSelected ? " is-active" : ""}`}
                  aria-current={isSelected ? "true" : undefined}
                  onClick={() => populateFromRole(r)}
                >
                  <div className="kprc-adm-role-item-top">
                    <strong className="kprc-adm-truncate">{r.name}</strong>
                    <span
                      className={`kprc-adm-role-badge${
                        r.permissions.isSuperAdmin
                          ? " is-super"
                          : r.isSystem
                            ? " is-system"
                            : " is-custom"
                      }`}
                    >
                      {r.permissions.isSuperAdmin
                        ? "مدیر کل"
                        : r.isSystem
                          ? "سیستمی"
                          : "سفارشی"}
                    </span>
                  </div>
                  <div className="kprc-adm-role-item-meta">
                    <span className="kprc-adm-mono" dir="ltr">
                      {r.slug}
                    </span>
                    <span>
                      {faNum(r.userCount ?? 0)} کاربر · {faNum(s.manageCount)} مدیریت
                      {s.viewCount > 0 ? ` · ${faNum(s.viewCount)} مشاهده` : ""}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Permission Matrix Workspace */}
      <form className="kprc-adm-card kprc-adm-roles-editor" onSubmit={handleSave}>
        <div className="kprc-adm-card-head">
          <div>
            <h2>
              {selectedSlug === "new"
                ? "تعریف نقش سفارشی جدید"
                : `ماتریس دسترسی: ${activeRole?.name ?? selectedSlug}`}
            </h2>
            <p className="kprc-adm-sub">
              تعیین دقیق دسترسی بخش‌به‌بخش (اسلایدرها، اخبار، مناقصات، تنظیمات، فرم‌ها و ابزارهای سیستمی)
              {dirty ? " — تغییرات ذخیره‌نشده دارید" : ""}
            </p>
          </div>
          <div className="kprc-adm-row-acts">
            {activeRole ? (
              <button
                type="button"
                className="kprc-adm-act-btn"
                onClick={() => startCreateNew(activeRole)}
              >
                <Icon name="copy" className="w-3.5 h-3.5" />
                <span>کپی نقش</span>
              </button>
            ) : null}
            {activeRole && activeRole.isSystem && !isLockedAdmin ? (
              <button
                type="button"
                className="kprc-adm-act-btn"
                disabled={saving}
                onClick={handleResetDefault}
              >
                بازنشانی پیش‌فرض
              </button>
            ) : null}
            {activeRole && !activeRole.isSystem ? (
              <button
                type="button"
                className={`kprc-adm-act-btn is-danger${
                  confirmDelete === activeRole.slug ? " is-armed" : ""
                }`}
                disabled={(activeRole.userCount ?? 0) > 0}
                title={
                  (activeRole.userCount ?? 0) > 0
                    ? "ابتدا نقش کاربران متصل به این نقش را تغییر دهید"
                    : "حذف نقش سفارشی"
                }
                onClick={handleDelete}
              >
                <Icon name="trash" className="w-3.5 h-3.5" />
                <span>{confirmDelete === activeRole.slug ? "تأیید حذف" : "حذف نقش"}</span>
              </button>
            ) : null}
            {!isLockedAdmin ? (
              <button type="submit" className="kprc-adm-btn-primary" disabled={saving}>
                <Icon name="check" className="w-4 h-4" />
                <span>
                  {saving
                    ? "در حال ذخیره..."
                    : selectedSlug === "new"
                      ? "ایجاد نقش"
                      : "ذخیره دسترسی‌ها"}
                </span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="kprc-adm-pad kprc-adm-stack">
          {isLockedAdmin ? (
            <div className="kprc-adm-role-lock-banner" role="note">
              <Icon name="shield" className="w-5 h-5 kprc-adm-shrink-0" />
              <div>
                <strong>نقش مدیر ارشد سامانه (غیرقابل تغییر)</strong>
                <p>
                  برای جلوگیری از قفل شدن دسترسی مدیریت، این نقش همواره دارای دسترسی کامل به کل سامانه
                  است. برای ایجاد نقش محدود یا تخصصی، روی «نقش جدید» یا «کپی نقش» کلیک کنید.
                </p>
              </div>
            </div>
          ) : null}

          {/* Role Identity Metadata */}
          <div className="kprc-adm-role-meta-grid">
            <label className="kprc-adm-field">
              <span>نام فارسی نقش</span>
              <input
                type="text"
                required
                disabled={isLockedAdmin}
                placeholder="مثلاً: مسئول اسلایدرها و اخبار"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setDirty(true);
                }}
              />
            </label>
            <label className="kprc-adm-field">
              <span>شناسه یکتا (انگلیسی)</span>
              <input
                type="text"
                dir="ltr"
                required
                disabled={selectedSlug !== "new"}
                placeholder="sliders_news_editor"
                pattern="^[a-z0-9][a-z0-9_-]{1,31}$"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""));
                  setDirty(true);
                }}
              />
            </label>
            <label className="kprc-adm-field is-full">
              <span>توضیحات مسئولیت نقش</span>
              <input
                type="text"
                disabled={isLockedAdmin}
                placeholder="توضیح کوتاه از حیطه وظایف و مجوزهای این نقش"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setDirty(true);
                }}
              />
            </label>
          </div>

          {/* Summary Strip + Presets + Matrix Filter */}
          <div className="kprc-adm-role-toolbar">
            <div className="kprc-adm-role-summary-pills">
              <span className="kprc-adm-status is-ok">
                <span className="kprc-adm-dot" aria-hidden="true" />
                {faNum(summary.manageCount)} بخش مدیریت کامل
              </span>
              <span className="kprc-adm-status is-info">
                <span className="kprc-adm-dot" aria-hidden="true" />
                {faNum(summary.viewCount)} بخش فقط مشاهده
              </span>
            </div>

            {!isLockedAdmin ? (
              <div className="kprc-adm-role-presets" aria-label="الگوهای آماده دسترسی">
                <span className="kprc-adm-muted" style={{ fontSize: "0.76rem" }}>
                  الگوی سریع:
                </span>
                <button type="button" className="kprc-adm-chip" onClick={() => applyPreset("empty")}>
                  پاک‌سازی همه
                </button>
                <button
                  type="button"
                  className="kprc-adm-chip"
                  onClick={() => applyPreset("news_sliders")}
                >
                  اخبار و اسلایدرها
                </button>
                <button
                  type="button"
                  className="kprc-adm-chip"
                  onClick={() => applyPreset("readonly")}
                >
                  ناظر کل (فقط مشاهده)
                </button>
                <button
                  type="button"
                  className="kprc-adm-chip"
                  onClick={() => applyPreset("full_editor")}
                >
                  سردبیر کامل
                </button>
              </div>
            ) : null}

            <div className="kprc-adm-search-wrap" style={{ maxWidth: "18rem" }}>
              <Icon name="search" className="kprc-adm-search-ic" />
              <input
                type="search"
                className="kprc-adm-search"
                placeholder="جستجوی بخش (مثلاً اسلایدر، خبر...)"
                aria-label="جستجو در ماتریس دسترسی‌ها"
                value={matrixFilter}
                onChange={(e) => setMatrixFilter(e.target.value)}
              />
              {matrixFilter ? (
                <button
                  type="button"
                  className="kprc-adm-search-clear"
                  aria-label="پاک کردن جستجو"
                  onClick={() => setMatrixFilter("")}
                >
                  <Icon name="x" className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          {/* 1-3) Collection Groups */}
          {filteredGroups.map(({ grp, list }) =>
            list.length > 0 ? (
              <section key={grp} className="kprc-adm-perm-group">
                <div className="kprc-adm-perm-group-head">
                  <div>
                    <h3>{GROUP_LABELS[grp]}</h3>
                    <span className="kprc-adm-sub">{faNum(list.length)} بخش محتوایی</span>
                  </div>
                  {!isLockedAdmin ? (
                    <div className="kprc-adm-perm-bulk">
                      <button
                        type="button"
                        className="kprc-adm-act-btn"
                        onClick={() => setGroupCollectionsLevel(grp, "none")}
                      >
                        همه عدم دسترسی
                      </button>
                      <button
                        type="button"
                        className="kprc-adm-act-btn"
                        onClick={() => setGroupCollectionsLevel(grp, "view")}
                      >
                        همه مشاهده
                      </button>
                      <button
                        type="button"
                        className="kprc-adm-act-btn"
                        onClick={() => setGroupCollectionsLevel(grp, "manage")}
                      >
                        همه مدیریت
                      </button>
                    </div>
                  ) : null}
                </div>
                <div className="kprc-adm-perm-rows">
                  {list.map((c) => {
                    const val = perms.isSuperAdmin ? "manage" : (perms.collections[c.key] ?? "none");
                    return (
                      <div key={c.key} className="kprc-adm-perm-row">
                        <div className="kprc-adm-perm-info">
                          <strong>{c.label}</strong>
                          <span className="kprc-adm-mono kprc-adm-muted" dir="ltr">
                            {c.key}
                          </span>
                        </div>
                        <SegmentedAccess
                          value={val}
                          disabled={isLockedAdmin}
                          ariaLabel={`سطح دسترسی ${c.label}`}
                          onChange={(next) => setCollectionLevel(c.key, next)}
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null,
          )}

          {/* 4) Site Settings */}
          {filteredSettings.length > 0 ? (
            <section className="kprc-adm-perm-group">
              <div className="kprc-adm-perm-group-head">
                <div>
                  <h3>تنظیمات سراسری سایت</h3>
                  <span className="kprc-adm-sub">{faNum(filteredSettings.length)} بخش ساختاری</span>
                </div>
                {!isLockedAdmin ? (
                  <div className="kprc-adm-perm-bulk">
                    <button
                      type="button"
                      className="kprc-adm-act-btn"
                      onClick={() => setAllSettingsLevel("none")}
                    >
                      همه عدم دسترسی
                    </button>
                    <button
                      type="button"
                      className="kprc-adm-act-btn"
                      onClick={() => setAllSettingsLevel("view")}
                    >
                      همه مشاهده
                    </button>
                    <button
                      type="button"
                      className="kprc-adm-act-btn"
                      onClick={() => setAllSettingsLevel("manage")}
                    >
                      همه مدیریت
                    </button>
                  </div>
                ) : null}
              </div>
              <div className="kprc-adm-perm-rows">
                {filteredSettings.map((k) => {
                  const val = perms.isSuperAdmin ? "manage" : (perms.settings[k] ?? "none");
                  return (
                    <div key={k} className="kprc-adm-perm-row">
                      <div className="kprc-adm-perm-info">
                        <strong>{SETTING_LABELS[k] ?? k}</strong>
                        <span className="kprc-adm-mono kprc-adm-muted" dir="ltr">
                          {k}
                        </span>
                      </div>
                      <SegmentedAccess
                        value={val}
                        disabled={isLockedAdmin}
                        ariaLabel={`سطح دسترسی ${SETTING_LABELS[k] ?? k}`}
                        onChange={(next) => setSettingLevel(k, next)}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* 5) CRM Submissions */}
          {filteredSubmissions.length > 0 ? (
            <section className="kprc-adm-perm-group">
              <div className="kprc-adm-perm-group-head">
                <div>
                  <h3>صندوق فرم‌های مخاطبان (CRM) و پیوست‌های محرمانه</h3>
                  <span className="kprc-adm-sub">
                    دسترسی دانلود فایل‌های خصوصی هر فرم تابع مجوز همان فرم است
                  </span>
                </div>
                {!isLockedAdmin ? (
                  <div className="kprc-adm-perm-bulk">
                    <button
                      type="button"
                      className="kprc-adm-act-btn"
                      onClick={() => setAllSubmissionsLevel("none")}
                    >
                      همه عدم دسترسی
                    </button>
                    <button
                      type="button"
                      className="kprc-adm-act-btn"
                      onClick={() => setAllSubmissionsLevel("view")}
                    >
                      همه مشاهده
                    </button>
                    <button
                      type="button"
                      className="kprc-adm-act-btn"
                      onClick={() => setAllSubmissionsLevel("manage")}
                    >
                      همه مدیریت
                    </button>
                  </div>
                ) : null}
              </div>
              <div className="kprc-adm-perm-rows">
                {filteredSubmissions.map((t) => {
                  const val = perms.isSuperAdmin ? "manage" : (perms.submissions[t] ?? "none");
                  return (
                    <div key={t} className="kprc-adm-perm-row">
                      <div className="kprc-adm-perm-info">
                        <strong>{FORM_TYPE_LABELS[t] ?? t}</strong>
                        <span className="kprc-adm-mono kprc-adm-muted" dir="ltr">
                          {t}
                        </span>
                      </div>
                      <SegmentedAccess
                        value={val}
                        disabled={isLockedAdmin}
                        ariaLabel={`سطح دسترسی فرم ${FORM_TYPE_LABELS[t] ?? t}`}
                        onChange={(next) => setSubmissionLevel(t, next)}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* 6) System & Governance Capabilities */}
          {!q ||
          "رسانه سطل زباله ممیزی کاربران نقش سیستم".includes(q) ||
          "media trash audit users roles".includes(q) ? (
            <section className="kprc-adm-perm-group">
              <div className="kprc-adm-perm-group-head">
                <div>
                  <h3>ابزارهای سیستمی و حاکمیتی</h3>
                  <span className="kprc-adm-sub">کتابخانه رسانه، بازیابی سطل زباله، ممیزی و RBAC</span>
                </div>
              </div>
              <div className="kprc-adm-perm-rows">
                <div className="kprc-adm-perm-row">
                  <div className="kprc-adm-perm-info">
                    <strong>کتابخانه رسانه عمومی</strong>
                    <span className="kprc-adm-sub">آپلود و مدیریت تصاویر و فایل‌های سایت</span>
                  </div>
                  <div className="kprc-adm-seg" role="radiogroup" aria-label="دسترسی کتابخانه رسانه">
                    {MEDIA_OPTIONS.map((opt) => {
                      const active = (perms.isSuperAdmin ? "manage" : perms.media) === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={isLockedAdmin}
                          className={`kprc-adm-seg-btn is-${
                            opt.value === "none" ? "none" : opt.value === "view" ? "view" : "manage"
                          }${active ? " is-active" : ""}`}
                          onClick={() => {
                            setPerms((p) => ({ ...p, isSuperAdmin: false, media: opt.value }));
                            setDirty(true);
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="kprc-adm-perm-row">
                  <div className="kprc-adm-perm-info">
                    <strong>سطل زباله و بازیابی محتوا</strong>
                    <span className="kprc-adm-sub">محدود به بخش‌هایی که کاربر مجوز آن را دارد</span>
                  </div>
                  <div className="kprc-adm-seg" role="radiogroup" aria-label="دسترسی سطل زباله">
                    {TRASH_OPTIONS.map((opt) => {
                      const active = (perms.isSuperAdmin ? "purge" : perms.trash) === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={isLockedAdmin}
                          className={`kprc-adm-seg-btn is-${
                            opt.value === "none" ? "none" : opt.value === "view" ? "view" : "manage"
                          }${active ? " is-active" : ""}`}
                          onClick={() => {
                            setPerms((p) => ({ ...p, isSuperAdmin: false, trash: opt.value }));
                            setDirty(true);
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="kprc-adm-perm-row">
                  <div className="kprc-adm-perm-info">
                    <strong>مشاهده گزارش ممیزی (Audit Log)</strong>
                    <span className="kprc-adm-sub">ردیابی تاریخچه تمام تغییرات سامانه</span>
                  </div>
                  <label className="kprc-adm-switch">
                    <input
                      type="checkbox"
                      disabled={isLockedAdmin}
                      checked={Boolean(perms.isSuperAdmin || perms.audit)}
                      onChange={(e) => {
                        setPerms((p) => ({ ...p, isSuperAdmin: false, audit: e.target.checked }));
                        setDirty(true);
                      }}
                    />
                    <span>{perms.isSuperAdmin || perms.audit ? "مجاز" : "غیرمجاز"}</span>
                  </label>
                </div>

                <div className="kprc-adm-perm-row">
                  <div className="kprc-adm-perm-info">
                    <strong>مدیریت کاربران سامانه</strong>
                    <span className="kprc-adm-sub">ایجاد، ویرایش، غیرفعال‌سازی و انتساب نقش به کاربران</span>
                  </div>
                  <label className="kprc-adm-switch">
                    <input
                      type="checkbox"
                      disabled={isLockedAdmin}
                      checked={Boolean(perms.isSuperAdmin || perms.manageUsers)}
                      onChange={(e) => {
                        setPerms((p) => ({
                          ...p,
                          isSuperAdmin: false,
                          manageUsers: e.target.checked,
                        }));
                        setDirty(true);
                      }}
                    />
                    <span>{perms.isSuperAdmin || perms.manageUsers ? "مجاز" : "غیرمجاز"}</span>
                  </label>
                </div>

                <div className="kprc-adm-perm-row">
                  <div className="kprc-adm-perm-info">
                    <strong>تعریف و مدیریت نقش‌ها (RBAC)</strong>
                    <span className="kprc-adm-sub">ایجاد نقش‌های سفارشی و تغییر ماتریس سطوح دسترسی</span>
                  </div>
                  <label className="kprc-adm-switch">
                    <input
                      type="checkbox"
                      disabled={isLockedAdmin}
                      checked={Boolean(perms.isSuperAdmin || perms.manageRoles)}
                      onChange={(e) => {
                        setPerms((p) => ({
                          ...p,
                          isSuperAdmin: false,
                          manageRoles: e.target.checked,
                        }));
                        setDirty(true);
                      }}
                    />
                    <span>{perms.isSuperAdmin || perms.manageRoles ? "مجاز" : "غیرمجاز"}</span>
                  </label>
                </div>
              </div>
            </section>
          ) : null}
        </div>
      </form>
    </div>
  );
}
