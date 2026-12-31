"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { useToast } from "@/components/Toast";
import {
  COLLECTIONS,
  COLLECTION_MAP,
  FORM_TYPE_LABELS,
  SETTING_LABELS,
  type CollectionKey,
} from "@/lib/cms/collections";
import {
  allowedSubmissionTypesFor,
  canManageCollection,
  canManageRolesPerm,
  canManageSetting,
  canManageUsersPerm,
  canUploadMedia,
  canViewAudit,
  canViewCollection,
  canViewMedia,
  canViewSetting,
  canViewTrash,
} from "@/lib/cms/permissions";
import { formatJalali } from "@/lib/jalali";
import { SettingsFormEditor } from "./SettingsFormEditor";
import { AuditPanel, TrashPanel, UsersPanel } from "./EnterprisePanels";
import { RolesPanel } from "./RolesPanel";
import { LoginView } from "./LoginView";
import { SubmissionsPanel, SubmissionDetailModal } from "./SubmissionsPanel";
import { MediaPanel } from "./MediaPanel";
import { SecurityPanel } from "./SecurityPanel";
import { ItemEditorModal } from "./ItemEditorModal";
import { PaginationBar } from "./PaginationBar";
import {
  GROUP_LABELS,
  STATUS_LABELS,
  faNum,
  getInitials,
  resolveImg,
  statusTone,
  type ActiveView,
  type AdminUser,
  type ContentItem,
  type OverviewData,
  type SubmissionItem,
  type UploadItem,
} from "./types";

const PAGE_SIZE = 50;

export function AdminDashboard({ initialUser }: { initialUser: AdminUser | null }) {
  const [user, setUser] = useState<AdminUser | null>(initialUser);
  const [view, setView] = useState<ActiveView>({ kind: "overview" });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [navFilter, setNavFilter] = useState("");

  // Data state
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [items, setItems] = useState<ContentItem[]>([]);
  const [itemTotal, setItemTotal] = useState(0);
  const [itemOffset, setItemOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(false);

  // Inline 2-step delete confirmation
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const confirmTimer = useRef<number | null>(null);

  // Editor modal state
  const [editing, setEditing] = useState<{
    mode: "create" | "edit";
    id?: string;
    expectedUpdatedAt?: string;
  } | null>(null);
  const [formState, setFormState] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  // Settings state (guarded against stale async responses — F-08)
  const [settingJson, setSettingJson] = useState("");
  const [settingUpdatedAt, setSettingUpdatedAt] = useState<string | null>(null);
  const [settingLoadedKey, setSettingLoadedKey] = useState<string | null>(null);
  const [settingError, setSettingError] = useState("");
  const settingReqId = useRef(0);
  const [savingSetting, setSavingSetting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Submissions state
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [subTotal, setSubTotal] = useState(0);
  const [subOffset, setSubOffset] = useState(0);
  const [subFilter, setSubFilter] = useState("");
  const [activeSub, setActiveSub] = useState<SubmissionItem | null>(null);

  // Uploads state
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [uploadTotal, setUploadTotal] = useState(0);
  const [uploadOffset, setUploadOffset] = useState(0);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const { show, node: toastNode } = useToast();

  const armConfirm = (id: string) => {
    setConfirmId(id);
    if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
    confirmTimer.current = window.setTimeout(() => setConfirmId(null), 4000);
  };

  useEffect(() => {
    return () => {
      if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (editing) setEditing(null);
      else if (activeSub) setActiveSub(null);
      else if (sidebarOpen) setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing, activeSub, sidebarOpen]);

  const copyText = (text: string, key: string, msg: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    show(msg, "success");
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1500);
  };

  const handleApiError = useCallback(
    async (res: Response, fallback: string) => {
      if (res.status === 401) {
        setUser(null);
        show("نشست کاربری منقضی شده است", "error");
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      show(data.error || fallback, "error");
    },
    [show],
  );

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview");
      if (!res.ok) return await handleApiError(res, "خطا در دریافت آمار");
      setOverview((await res.json()) as OverviewData);
    } finally {
      setLoading(false);
    }
  }, [handleApiError]);

  const loadCollection = useCallback(
    async (key: CollectionKey, q = "", status = "", offset = 0) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          limit: String(PAGE_SIZE),
          offset: String(offset),
        });
        if (q.trim()) params.set("q", q.trim());
        if (status) params.set("status", status);
        const res = await fetch(`/api/admin/items/${key}?${params.toString()}`);
        if (!res.ok) return await handleApiError(res, "خطا در دریافت لیست");
        const json = (await res.json()) as { data: ContentItem[]; total?: number };
        setItems(json.data);
        setItemTotal(json.total ?? json.data.length);
      } finally {
        setLoading(false);
      }
    },
    [handleApiError],
  );

  const loadSetting = useCallback(
    async (key: string) => {
      const reqId = ++settingReqId.current;
      setSettingJson("");
      setSettingUpdatedAt(null);
      setSettingLoadedKey(null);
      setSettingError("");
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/settings/${key}`);
        if (reqId !== settingReqId.current) return;
        if (!res.ok) {
          if (res.status === 401) {
            setUser(null);
            show("نشست کاربری منقضی شده است", "error");
            return;
          }
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          const msg = data.error || "خطا در دریافت تنظیمات";
          setSettingError(msg);
          show(msg, "error");
          return;
        }
        const json = (await res.json()) as { value: unknown; updatedAt?: string | null };
        if (reqId !== settingReqId.current) return;
        setSettingJson(JSON.stringify(json.value, null, 2));
        setSettingUpdatedAt(json.updatedAt ?? null);
        setSettingLoadedKey(key);
      } catch {
        if (reqId === settingReqId.current) {
          setSettingError("خطا در برقراری ارتباط با سرور برای دریافت تنظیمات");
        }
      } finally {
        if (reqId === settingReqId.current) setLoading(false);
      }
    },
    [show],
  );

  const loadSubmissions = useCallback(
    async (formType = "", offset = 0) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          limit: String(PAGE_SIZE),
          offset: String(offset),
        });
        if (formType) params.set("formType", formType);
        const res = await fetch(`/api/admin/submissions?${params.toString()}`);
        if (!res.ok) return await handleApiError(res, "خطا در دریافت پیام‌ها");
        const json = (await res.json()) as { data: SubmissionItem[]; total?: number };
        setSubmissions(json.data);
        setSubTotal(json.total ?? json.data.length);
      } finally {
        setLoading(false);
      }
    },
    [handleApiError],
  );

  const loadUploads = useCallback(
    async (offset = 0) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          limit: String(PAGE_SIZE),
          offset: String(offset),
        });
        const res = await fetch(`/api/admin/uploads?${params.toString()}`);
        if (!res.ok) return await handleApiError(res, "خطا در دریافت فایل‌ها");
        const json = (await res.json()) as { data: UploadItem[]; total?: number };
        setUploads(json.data);
        setUploadTotal(json.total ?? json.data.length);
      } finally {
        setLoading(false);
      }
    },
    [handleApiError],
  );

  useEffect(() => {
    if (!user) return;
    if (view.kind === "overview") loadOverview();
    else if (view.kind === "collection") loadCollection(view.key, search, statusFilter, itemOffset);
    else if (view.kind === "settings") loadSetting(view.key);
    else if (view.kind === "submissions") loadSubmissions(subFilter, subOffset);
    else if (view.kind === "uploads") loadUploads(uploadOffset);
  }, [
    user,
    view,
    search,
    statusFilter,
    itemOffset,
    subFilter,
    subOffset,
    uploadOffset,
    loadOverview,
    loadCollection,
    loadSetting,
    loadSubmissions,
    loadUploads,
  ]);

  const perms = user?.permissions;
  const allowSubmissions = useMemo(
    () => allowedSubmissionTypesFor(perms).length > 0,
    [perms],
  );
  const allowMedia = canViewMedia(perms);
  const allowTrash = canViewTrash(perms);
  const allowAudit = canViewAudit(perms);
  const allowUsers = canManageUsersPerm(perms);
  const allowRoles = canManageRolesPerm(perms);

  const visibleCollections = useMemo(
    () => COLLECTIONS.filter((c) => canViewCollection(perms, c.key)),
    [perms],
  );

  const jsonCheck = useMemo<{ ok: true } | { ok: false; error: string }>(() => {
    if (!settingJson.trim()) return { ok: false, error: "متن JSON خالی است" };
    try {
      JSON.parse(settingJson);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "خطای نحوی JSON",
      };
    }
  }, [settingJson]);

  const filteredItems = items;

  const filteredCollectionGroups = useMemo(() => {
    const q = navFilter.trim().toLowerCase();
    return (["content", "home", "pages"] as const).map((grp) => ({
      grp,
      list: visibleCollections.filter(
        (c) => c.group === grp && (!q || c.label.toLowerCase().includes(q) || c.key.includes(q)),
      ),
    }));
  }, [navFilter, visibleCollections]);

  const filteredSettings = useMemo(() => {
    const q = navFilter.trim().toLowerCase();
    return Object.entries(SETTING_LABELS).filter(
      ([k, label]) =>
        canViewSetting(perms, k) &&
        (!q || label.toLowerCase().includes(q) || k.toLowerCase().includes(q)),
    );
  }, [navFilter, perms]);

  const distributionBars = useMemo(() => {
    if (!overview) return [];
    const entries = visibleCollections
      .map((c) => ({
        key: c.key,
        label: c.label,
        count: overview.collections[c.key] ?? 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
    const max = Math.max(1, entries[0]?.count ?? 1);
    return entries.map((e, idx) => ({ ...e, pct: Math.round((e.count / max) * 100), isLead: idx === 0 }));
  }, [overview, visibleCollections]);

  const totalContentCount = useMemo(
    () => (overview ? Object.values(overview.collections).reduce((a, b) => a + b, 0) : 0),
    [overview],
  );

  const doLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setView({ kind: "overview" });
    show("از پنل مدیریت خارج شدید", "success");
  };

  const openCreate = (colKey: CollectionKey) => {
    const meta = COLLECTION_MAP.get(colKey)!;
    const init: Record<string, unknown> = { status: meta.defaultStatus, priority: 0 };
    for (const f of meta.fields) {
      if (f.type === "lines" || f.type === "json") init[f.key] = "";
      else if (f.type === "boolean") init[f.key] = false;
      else if (f.type === "number") init[f.key] = 0;
      else if (f.key === "status") init[f.key] = meta.defaultStatus;
      else if (f.key === "createdAt") init[f.key] = new Date().toISOString().slice(0, 10);
      else if (f.type === "select" && f.options?.[0]) init[f.key] = f.options[0].value;
      else init[f.key] = "";
    }
    setFormState(init);
    setEditing({ mode: "create" });
  };

  const openEdit = async (item: ContentItem) => {
    setLoading(true);
    let target = item;
    try {
      const res = await fetch(`/api/admin/items/${item.collection}/${item.id}`);
      if (!res.ok) {
        await handleApiError(res, "خطا در دریافت اطلاعات به‌روز آیتم");
        return;
      }
      const json = (await res.json()) as { data?: ContentItem };
      if (json.data) target = json.data;
    } finally {
      setLoading(false);
    }

    const meta = COLLECTION_MAP.get(target.collection)!;
    const init: Record<string, unknown> = {};
    for (const f of meta.fields) {
      const raw =
        f.target === "body"
          ? target.body[f.key]
          : (target as unknown as Record<string, unknown>)[f.key];
      if (f.type === "lines") {
        init[f.key] = Array.isArray(raw) ? raw.join("\n") : "";
      } else if (f.type === "json") {
        init[f.key] = raw ? JSON.stringify(raw, null, 2) : "";
      } else if (f.type === "date") {
        init[f.key] = typeof raw === "string" && raw ? raw.slice(0, 10) : "";
      } else if (f.type === "boolean") {
        init[f.key] = Boolean(raw);
      } else if (f.type === "number") {
        init[f.key] = Number(raw ?? 0);
      } else {
        init[f.key] = raw ?? "";
      }
    }
    setFormState(init);
    setEditing({ mode: "edit", id: target.id, expectedUpdatedAt: target.updatedAt });
  };

  const uploadForField = async (fieldKey: string, file: File | null) => {
    if (!file) return;
    setUploadingField(fieldKey);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/uploads", { method: "POST", body: fd });
      const json = (await res.json().catch(() => ({}))) as { data?: UploadItem; error?: string };
      if (!res.ok || !json.data) {
        show(json.error || "خطا در آپلود فایل", "error");
        return;
      }
      setFormState((prev) => ({ ...prev, [fieldKey]: json.data!.url }));
      show("فایل آپلود شد", "success");
    } finally {
      setUploadingField(null);
    }
  };

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (view.kind !== "collection" || !editing) return;
    const meta = COLLECTION_MAP.get(view.key)!;

    const payload: Record<string, unknown> = {};
    const bodyObj: Record<string, unknown> = {};

    for (const f of meta.fields) {
      const val = formState[f.key];
      let converted: unknown = val;
      if (f.type === "lines") {
        converted = String(val ?? "")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
      } else if (f.type === "json") {
        const s = String(val ?? "").trim();
        if (!s) converted = null;
        else {
          try {
            converted = JSON.parse(s);
          } catch {
            show(`فرمت JSON فیلد «${f.label}» معتبر نیست`, "error");
            return;
          }
        }
      } else if (f.type === "number") {
        converted = Number(val ?? 0);
      } else if (f.type === "date") {
        const s = String(val ?? "").trim();
        converted = s ? new Date(s).toISOString() : null;
      } else if (f.type === "boolean") {
        converted = Boolean(val);
      } else {
        converted = String(val ?? "").trim();
      }

      if (f.target === "body") bodyObj[f.key] = converted;
      else payload[f.key] = converted;
    }

    payload.body = bodyObj;
    if (editing.mode === "edit" && editing.expectedUpdatedAt) {
      payload.expectedUpdatedAt = editing.expectedUpdatedAt;
    }
    if (!String(payload.title ?? "").trim()) {
      show("عنوان الزامی است", "error");
      return;
    }

    setSaving(true);
    try {
      const url =
        editing.mode === "create"
          ? `/api/admin/items/${view.key}`
          : `/api/admin/items/${view.key}/${editing.id}`;
      const method = editing.mode === "create" ? "POST" : "PATCH";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return await handleApiError(res, "خطا در ذخیره اطلاعات");
      show(editing.mode === "create" ? "آیتم جدید اضافه شد" : "تغییرات ذخیره شد", "success");
      setEditing(null);
      await loadCollection(view.key, search, statusFilter, itemOffset);
    } finally {
      setSaving(false);
    }
  };

  const removeItem = async (id: string) => {
    if (view.kind !== "collection") return;
    if (confirmId !== `item:${id}`) {
      armConfirm(`item:${id}`);
      return;
    }
    setConfirmId(null);
    const res = await fetch(`/api/admin/items/${view.key}/${id}`, { method: "DELETE" });
    if (!res.ok) return await handleApiError(res, "خطا در حذف آیتم");
    show("آیتم حذف شد", "success");
    await loadCollection(view.key, search, statusFilter, itemOffset);
  };

  const formatSettingJson = () => {
    if (!jsonCheck.ok) return;
    setSettingJson(JSON.stringify(JSON.parse(settingJson), null, 2));
  };

  const saveSetting = async () => {
    if (view.kind !== "settings") return;
    if (settingLoadedKey !== view.key || settingError) {
      show("تنظیمات این بخش هنوز به‌درستی بارگذاری نشده است", "error");
      return;
    }
    if (!jsonCheck.ok) {
      show("ساختار JSON معتبر نیست", "error");
      return;
    }
    setSavingSetting(true);
    try {
      const res = await fetch(`/api/admin/settings/${view.key}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          value: JSON.parse(settingJson),
          expectedUpdatedAt: settingUpdatedAt ?? undefined,
        }),
      });
      if (!res.ok) return await handleApiError(res, "خطا در ذخیره تنظیمات");
      const saved = (await res.json().catch(() => ({}))) as { updatedAt?: string };
      if (saved.updatedAt) setSettingUpdatedAt(saved.updatedAt);
      show("تنظیمات در دیتابیس ذخیره شد", "success");
    } finally {
      setSavingSetting(false);
    }
  };

  const setSubStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/admin/submissions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) return await handleApiError(res, "خطا در تغییر وضعیت");
    show("وضعیت به‌روزرسانی شد", "success");
    if (view.kind === "submissions") await loadSubmissions(subFilter, subOffset);
    else if (view.kind === "overview") await loadOverview();
    if (activeSub?.id === id) setActiveSub({ ...activeSub, status });
  };

  const removeSub = async (id: string) => {
    if (confirmId !== `sub:${id}`) {
      armConfirm(`sub:${id}`);
      return;
    }
    setConfirmId(null);
    const res = await fetch(`/api/admin/submissions/${id}`, { method: "DELETE" });
    if (!res.ok) return await handleApiError(res, "خطا در حذف");
    setActiveSub(null);
    show("درخواست حذف شد", "success");
    if (view.kind === "submissions") await loadSubmissions(subFilter, subOffset);
    else if (view.kind === "overview") await loadOverview();
  };

  const handleDirectUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingMedia(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/uploads", { method: "POST", body: fd });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        show(json.error || "خطا در آپلود", "error");
        return;
      }
      show("فایل در کتابخانه رسانه ذخیره شد", "success");
      setUploadOffset(0);
      await loadUploads(0);
    } finally {
      setUploadingMedia(false);
    }
  };

  const removeUpload = async (id: string) => {
    if (confirmId !== `up:${id}`) {
      armConfirm(`up:${id}`);
      return;
    }
    setConfirmId(null);
    const res = await fetch(`/api/admin/uploads/${id}`, { method: "DELETE" });
    if (!res.ok) return await handleApiError(res, "خطا در حذف فایل");
    show("فایل حذف شد", "success");
    await loadUploads(uploadOffset);
  };

  if (!user) {
    return (
      <LoginView
        onSuccess={(nextUser) => setUser(nextUser)}
        onNotify={(msg, kind) => show(msg, kind)}
        toastNode={toastNode}
      />
    );
  }

  const activeMeta = view.kind === "collection" ? COLLECTION_MAP.get(view.key) : undefined;
  const canManageActiveCol = activeMeta
    ? canManageCollection(user.permissions, activeMeta.key)
    : false;

  const viewContext =
    view.kind === "overview"
      ? "پایش و کنترل"
      : view.kind === "collection"
        ? GROUP_LABELS[activeMeta?.group ?? "content"]
        : view.kind === "settings"
          ? "تنظیمات سراسری"
          : view.kind === "submissions"
            ? "ارتباط با کاربران"
            : view.kind === "uploads"
              ? "فایل‌ها"
              : view.kind === "trash"
                ? "بازیابی محتوا"
                : view.kind === "audit"
                  ? "پایش و کنترل"
                  : view.kind === "users" || view.kind === "roles"
                    ? "دسترسی‌ها و حاکمیت RBAC"
                    : "حساب کاربری";

  const selectView = (next: ActiveView) => {
    setView(next);
    setSearch("");
    setStatusFilter("");
    setItemOffset(0);
    setSubFilter("");
    setSubOffset(0);
    setUploadOffset(0);
    setConfirmId(null);
    setEditing(null);
    setActiveSub(null);
    setSidebarOpen(false);
  };

  const quickCollections = visibleCollections.filter((c) => c.group === "content");

  return (
    <div className="kprc-adm-shell" dir="rtl" lang="fa">
      {sidebarOpen ? (
        <div
          className="kprc-adm-backdrop"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside className={`kprc-adm-sidebar${sidebarOpen ? " is-open" : ""}`} aria-label="ناوبری پنل">
        <div className="kprc-adm-brand">
          <img src="/images/logo.png" alt="KPRC" className="kprc-adm-brand-logo" />
          <div className="kprc-adm-brand-copy">
            <strong>مدیریت KPRC</strong>
            <span>پایگاه داده واحد</span>
          </div>
          <button
            type="button"
            className="kprc-adm-side-close"
            aria-label="بستن منو"
            onClick={() => setSidebarOpen(false)}
          >
            <Icon name="x" className="w-4 h-4" />
          </button>
        </div>

        <div className="kprc-adm-nav-filter-wrap">
          <Icon name="search" className="kprc-adm-nav-filter-ic" />
          <input
            type="search"
            className="kprc-adm-nav-filter"
            placeholder="یافتن بخش"
            aria-label="جستجو در منوی مدیریت"
            value={navFilter}
            onChange={(e) => setNavFilter(e.target.value)}
          />
          {navFilter ? (
            <button
              type="button"
              className="kprc-adm-nav-clear"
              aria-label="پاک کردن جستجو"
              onClick={() => setNavFilter("")}
            >
              <Icon name="x" className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>

        <nav className="kprc-adm-nav" aria-label="منوی مدیریت">
          {!navFilter ? (
            <>
              <button
                type="button"
                className={`kprc-adm-nav-item${view.kind === "overview" ? " is-active" : ""}`}
                aria-current={view.kind === "overview" ? "page" : undefined}
                onClick={() => selectView({ kind: "overview" })}
              >
                <span className="kprc-adm-nav-lead">
                  <Icon name="thLarge" className="kprc-adm-nav-ic" />
                  <span>نمای کلی</span>
                </span>
              </button>

              {allowSubmissions ? (
                <button
                  type="button"
                  className={`kprc-adm-nav-item${view.kind === "submissions" ? " is-active" : ""}`}
                  aria-current={view.kind === "submissions" ? "page" : undefined}
                  onClick={() => selectView({ kind: "submissions" })}
                >
                  <span className="kprc-adm-nav-lead">
                    <Icon name="mail" className="kprc-adm-nav-ic" />
                    <span>فرم‌های ارسالی</span>
                  </span>
                  {overview && overview.submissionsNew > 0 ? (
                    <span className="kprc-adm-pill">{faNum(overview.submissionsNew)}</span>
                  ) : null}
                </button>
              ) : null}

              {allowMedia ? (
                <button
                  type="button"
                  className={`kprc-adm-nav-item${view.kind === "uploads" ? " is-active" : ""}`}
                  aria-current={view.kind === "uploads" ? "page" : undefined}
                  onClick={() => selectView({ kind: "uploads" })}
                >
                  <span className="kprc-adm-nav-lead">
                    <Icon name="upload" className="kprc-adm-nav-ic" />
                    <span>کتابخانه رسانه</span>
                  </span>
                  {overview ? <span className="kprc-adm-cnt">{faNum(overview.uploadsTotal)}</span> : null}
                </button>
              ) : null}
            </>
          ) : null}

          {filteredCollectionGroups.map(({ grp, list }) =>
            list.length > 0 ? (
              <div key={grp} className="kprc-adm-nav-group">
                <div className="kprc-adm-nav-label">{GROUP_LABELS[grp]}</div>
                {list.map((c) => {
                  const active = view.kind === "collection" && view.key === c.key;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      className={`kprc-adm-nav-item${active ? " is-active" : ""}`}
                      aria-current={active ? "page" : undefined}
                      onClick={() => selectView({ kind: "collection", key: c.key })}
                    >
                      <span className="kprc-adm-truncate">{c.label}</span>
                      {overview?.collections[c.key] !== undefined ? (
                        <span className="kprc-adm-cnt">{faNum(overview.collections[c.key])}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null,
          )}

          {filteredSettings.length > 0 ? (
            <div className="kprc-adm-nav-group">
              <div className="kprc-adm-nav-label">تنظیمات سراسری</div>
              {filteredSettings.map(([k, label]) => {
                const active = view.kind === "settings" && view.key === k;
                return (
                  <button
                    key={k}
                    type="button"
                    className={`kprc-adm-nav-item${active ? " is-active" : ""}`}
                    aria-current={active ? "page" : undefined}
                    onClick={() => selectView({ kind: "settings", key: k })}
                  >
                    <span className="kprc-adm-truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {!navFilter ? (
            <div className="kprc-adm-nav-group">
              <div className="kprc-adm-nav-label">حاکمیت و سیستم</div>
              {allowTrash ? (
                <button
                  type="button"
                  className={`kprc-adm-nav-item${view.kind === "trash" ? " is-active" : ""}`}
                  aria-current={view.kind === "trash" ? "page" : undefined}
                  onClick={() => selectView({ kind: "trash" })}
                >
                  <span className="kprc-adm-nav-lead">
                    <Icon name="trash" className="kprc-adm-nav-ic" />
                    <span>سطل زباله</span>
                  </span>
                  {overview?.trashTotal ? <span className="kprc-adm-cnt">{faNum(overview.trashTotal)}</span> : null}
                </button>
              ) : null}
              {allowAudit ? (
                <button
                  type="button"
                  className={`kprc-adm-nav-item${view.kind === "audit" ? " is-active" : ""}`}
                  aria-current={view.kind === "audit" ? "page" : undefined}
                  onClick={() => selectView({ kind: "audit" })}
                >
                  <span className="kprc-adm-nav-lead">
                    <Icon name="clipboardCheck" className="kprc-adm-nav-ic" />
                    <span>گزارش ممیزی</span>
                  </span>
                  {overview?.auditTotal ? <span className="kprc-adm-cnt">{faNum(overview.auditTotal)}</span> : null}
                </button>
              ) : null}
              {allowRoles ? (
                <button
                  type="button"
                  className={`kprc-adm-nav-item${view.kind === "roles" ? " is-active" : ""}`}
                  aria-current={view.kind === "roles" ? "page" : undefined}
                  onClick={() => selectView({ kind: "roles" })}
                >
                  <span className="kprc-adm-nav-lead">
                    <Icon name="cogs" className="kprc-adm-nav-ic" />
                    <span>نقش‌ها و سطوح دسترسی</span>
                  </span>
                  {overview?.rolesTotal ? <span className="kprc-adm-cnt">{faNum(overview.rolesTotal)}</span> : null}
                </button>
              ) : null}
              {allowUsers ? (
                <button
                  type="button"
                  className={`kprc-adm-nav-item${view.kind === "users" ? " is-active" : ""}`}
                  aria-current={view.kind === "users" ? "page" : undefined}
                  onClick={() => selectView({ kind: "users" })}
                >
                  <span className="kprc-adm-nav-lead">
                    <Icon name="key" className="kprc-adm-nav-ic" />
                    <span>کاربران سامانه</span>
                  </span>
                  {overview?.usersTotal ? <span className="kprc-adm-cnt">{faNum(overview.usersTotal)}</span> : null}
                </button>
              ) : null}
              <button
                type="button"
                className={`kprc-adm-nav-item${view.kind === "security" ? " is-active" : ""}`}
                aria-current={view.kind === "security" ? "page" : undefined}
                onClick={() => selectView({ kind: "security" })}
              >
                <span className="kprc-adm-nav-lead">
                  <Icon name="shield" className="kprc-adm-nav-ic" />
                  <span>امنیت و رمز عبور</span>
                </span>
              </button>
            </div>
          ) : null}
        </nav>

        <div className="kprc-adm-side-foot">
          <Link href="/" target="_blank" rel="noopener noreferrer" className="kprc-adm-foot-btn">
            <Icon name="globe" className="w-4 h-4" />
            <span>مشاهده سایت</span>
          </Link>
          <button type="button" onClick={doLogout} className="kprc-adm-foot-btn is-danger">
            <span>خروج</span>
          </button>
        </div>
      </aside>

      <main className="kprc-adm-main">
        <header className="kprc-adm-topbar">
          <div className="kprc-adm-topbar-start">
            <button
              type="button"
              className="kprc-adm-burger"
              aria-label="باز کردن منو"
              onClick={() => setSidebarOpen(true)}
            >
              <Icon name="hamburger" className="w-5 h-5" />
            </button>
            <div className="kprc-adm-heading">
              <span className="kprc-adm-context">{viewContext}</span>
              <h1 className="kprc-adm-title">
                {view.kind === "overview" && "داشبورد مدیریت محتوا"}
                {view.kind === "collection" && activeMeta?.label}
                {view.kind === "settings" && SETTING_LABELS[view.key]}
                {view.kind === "submissions" && "صندوق فرم‌های ارسالی"}
                {view.kind === "uploads" && "کتابخانه رسانه"}
                {view.kind === "trash" && "سطل زباله و بازیابی محتوا"}
                {view.kind === "audit" && "گزارش ممیزی (Audit Log)"}
                {view.kind === "roles" && "مدیریت نقش‌ها و ماتریس سطوح دسترسی (RBAC)"}
                {view.kind === "users" && "مدیریت کاربران سامانه"}
                {view.kind === "security" && "امنیت و رمز عبور"}
              </h1>
            </div>
          </div>

          <div className="kprc-adm-topbar-end">
            <span className="kprc-adm-topbar-role">{user.roleName}</span>
            <span className="kprc-adm-avatar" aria-hidden="true">
              {getInitials(user.displayName)}
            </span>
            <span className="kprc-adm-user">{user.displayName}</span>
          </div>

          {loading ? (
            <div className="kprc-adm-progress" role="status" aria-label="در حال بارگذاری" />
          ) : null}
        </header>

        <div className="kprc-adm-content">
          {view.kind === "overview" && overview ? (
            <div className="kprc-adm-stack">
              <div className="kprc-adm-kpis">
                {allowSubmissions ? (
                  <button
                    type="button"
                    className={`kprc-adm-kpi${overview.submissionsNew > 0 ? " is-alert" : ""}`}
                    onClick={() => selectView({ kind: "submissions" })}
                  >
                    <span className="kprc-adm-kpi-label">در انتظار بررسی</span>
                    <strong className="kprc-adm-kpi-val">{faNum(overview.submissionsNew)}</strong>
                    <span className="kprc-adm-kpi-meta">
                      از کل {faNum(overview.submissionsTotal)} پیام مجاز شما
                    </span>
                  </button>
                ) : null}
                {visibleCollections.length > 0 ? (
                  <div className="kprc-adm-kpi">
                    <span className="kprc-adm-kpi-label">رکوردهای در دسترس</span>
                    <strong className="kprc-adm-kpi-val">{faNum(totalContentCount)}</strong>
                    <span className="kprc-adm-kpi-meta">
                      در {faNum(visibleCollections.length)} بخش مجاز
                    </span>
                  </div>
                ) : null}
                {canViewCollection(user.permissions, "events") ? (
                  <button
                    type="button"
                    className="kprc-adm-kpi"
                    onClick={() => selectView({ kind: "collection", key: "events" })}
                  >
                    <span className="kprc-adm-kpi-label">اخبار و رویدادها</span>
                    <strong className="kprc-adm-kpi-val">{faNum(overview.collections.events ?? 0)}</strong>
                    <span className="kprc-adm-kpi-meta">منتشرشده در سایت</span>
                  </button>
                ) : null}
                {canViewCollection(user.permissions, "auctions") ? (
                  <button
                    type="button"
                    className="kprc-adm-kpi"
                    onClick={() => selectView({ kind: "collection", key: "auctions" })}
                  >
                    <span className="kprc-adm-kpi-label">مناقصات و مزایدات</span>
                    <strong className="kprc-adm-kpi-val">{faNum(overview.collections.auctions ?? 0)}</strong>
                    <span className="kprc-adm-kpi-meta">کل آگهی‌های ثبت‌شده</span>
                  </button>
                ) : null}
                {allowMedia ? (
                  <button
                    type="button"
                    className="kprc-adm-kpi"
                    onClick={() => selectView({ kind: "uploads" })}
                  >
                    <span className="kprc-adm-kpi-label">فایل‌های رسانه</span>
                    <strong className="kprc-adm-kpi-val">{faNum(overview.uploadsTotal)}</strong>
                    <span className="kprc-adm-kpi-meta">تصاویر و اسناد سایت</span>
                  </button>
                ) : null}
                {allowRoles ? (
                  <button
                    type="button"
                    className="kprc-adm-kpi"
                    onClick={() => selectView({ kind: "roles" })}
                  >
                    <span className="kprc-adm-kpi-label">نقش‌های دسترسی</span>
                    <strong className="kprc-adm-kpi-val">{faNum(overview.rolesTotal ?? 0)}</strong>
                    <span className="kprc-adm-kpi-meta">مدیریت ماتریس RBAC</span>
                  </button>
                ) : null}
              </div>

              {visibleCollections.length > 0 ? (
                <div className="kprc-adm-ov-grid">
                  <section className="kprc-adm-card" aria-label="توزیع محتوای پایگاه داده">
                    <div className="kprc-adm-card-head">
                      <div>
                        <h2>توزیع بخش‌های در دسترس شما</h2>
                        <p className="kprc-adm-sub">آمار زنده SQLite مطابق سطح دسترسی نقش «{user.roleName}»</p>
                      </div>
                    </div>
                    <div className="kprc-adm-bars">
                      {distributionBars.map((row) => (
                        <button
                          key={row.key}
                          type="button"
                          className="kprc-adm-bar-row"
                          onClick={() => selectView({ kind: "collection", key: row.key })}
                        >
                          <span className="kprc-adm-bar-label">{row.label}</span>
                          <span className="kprc-adm-bar-track">
                            <span
                              className={`kprc-adm-bar-fill${row.isLead ? " is-lead" : ""}`}
                              style={{ width: `${row.pct}%` }}
                            />
                          </span>
                          <span className="kprc-adm-bar-num">{faNum(row.count)}</span>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="kprc-adm-card" aria-label="دسترسی سریع بخش‌های اصلی">
                    <div className="kprc-adm-card-head">
                      <h2>بخش‌های پرکاربرد</h2>
                    </div>
                    <div className="kprc-adm-quick-list">
                      {(quickCollections.length > 0 ? quickCollections : visibleCollections).map((c) => (
                        <button
                          key={c.key}
                          type="button"
                          className="kprc-adm-quick-row"
                          onClick={() => selectView({ kind: "collection", key: c.key })}
                        >
                          <span className="kprc-adm-quick-name">{c.label}</span>
                          <span className="kprc-adm-quick-end">
                            <span className="kprc-adm-quick-cnt">
                              {faNum(overview.collections[c.key] ?? 0)}
                            </span>
                            <Icon name="chevronLeft" className="w-4 h-4" />
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                </div>
              ) : null}

              {allowSubmissions ? (
                <section className="kprc-adm-card" aria-label="آخرین فرم‌های ارسالی">
                  <div className="kprc-adm-card-head">
                    <h2>آخرین فرم‌های ارسالی</h2>
                    <button
                      type="button"
                      className="kprc-adm-act-btn"
                      onClick={() => selectView({ kind: "submissions" })}
                    >
                      مشاهده صندوق
                    </button>
                  </div>
                  {overview.recentSubmissions.length === 0 ? (
                    <div className="kprc-adm-empty">
                      <Icon name="mail" className="kprc-adm-empty-ic" />
                      <p>هنوز فرمی در بخش‌های مجاز شما ثبت نشده است</p>
                    </div>
                  ) : (
                    <div className="kprc-adm-table-wrap">
                      <table className="kprc-adm-table">
                        <thead>
                          <tr>
                            <th>نوع فرم</th>
                            <th>نام / شرکت</th>
                            <th>کد رهگیری</th>
                            <th>وضعیت</th>
                            <th className="is-end">تاریخ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {overview.recentSubmissions.map((s) => (
                            <tr
                              key={s.id}
                              className="is-clickable"
                              onClick={() => setActiveSub(s)}
                            >
                              <td className="kprc-adm-strong">{FORM_TYPE_LABELS[s.formType] ?? s.formType}</td>
                              <td>
                                <bdi>{s.fullName || "—"}</bdi>
                              </td>
                              <td>
                                <bdi dir="ltr" className="kprc-adm-mono">
                                  {s.trackingCode}
                                </bdi>
                              </td>
                              <td>
                                <span className={`kprc-adm-status is-${statusTone(s.status)}`}>
                                  <span className="kprc-adm-dot" aria-hidden="true" />
                                  {STATUS_LABELS[s.status] ?? s.status}
                                </span>
                              </td>
                              <td className="is-end kprc-adm-muted kprc-adm-num">
                                {formatJalali(s.createdAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              ) : null}
            </div>
          ) : null}

          {view.kind === "collection" && activeMeta ? (
            <div className="kprc-adm-card">
              <div className="kprc-adm-card-head">
                <div className="kprc-adm-toolbar-start">
                  <div className="kprc-adm-search-wrap">
                    <Icon name="search" className="kprc-adm-search-ic" />
                    <input
                      type="search"
                      className="kprc-adm-search"
                      placeholder={`جستجو در ${activeMeta.label}`}
                      aria-label={`جستجو در ${activeMeta.label}`}
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setItemOffset(0);
                      }}
                    />
                    {search ? (
                      <button
                        type="button"
                        className="kprc-adm-search-clear"
                        aria-label="پاک کردن جستجو"
                        onClick={() => {
                          setSearch("");
                          setItemOffset(0);
                        }}
                      >
                        <Icon name="x" className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                  <span className="kprc-adm-count-meta">{faNum(itemTotal)} مورد</span>
                </div>

                {canManageActiveCol ? (
                  <button
                    type="button"
                    className="kprc-adm-btn-primary"
                    onClick={() => openCreate(activeMeta.key)}
                  >
                    <Icon name="plusCircle" className="w-4 h-4" />
                    <span>افزودن مورد</span>
                  </button>
                ) : (
                  <span className="kprc-adm-status is-info">فقط مشاهده</span>
                )}
              </div>

              {activeMeta.statuses.length > 1 ? (
                <div className="kprc-adm-chips" role="tablist" aria-label="فیلتر وضعیت">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={statusFilter === ""}
                    className={`kprc-adm-chip${statusFilter === "" ? " is-active" : ""}`}
                    onClick={() => {
                      setStatusFilter("");
                      setItemOffset(0);
                    }}
                  >
                    همه
                  </button>
                  {activeMeta.statuses.map((st) => (
                    <button
                      key={st.value}
                      type="button"
                      role="tab"
                      aria-selected={statusFilter === st.value}
                      className={`kprc-adm-chip${statusFilter === st.value ? " is-active" : ""}`}
                      onClick={() => {
                        setStatusFilter(st.value);
                        setItemOffset(0);
                      }}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="kprc-adm-table-wrap">
                <table className="kprc-adm-table">
                  <thead>
                    <tr>
                      {activeMeta.hasImage ? <th>تصویر</th> : null}
                      <th>عنوان</th>
                      <th>وضعیت</th>
                      <th>ترتیب</th>
                      <th>به‌روزرسانی</th>
                      {canManageActiveCol ? <th className="is-end">عملیات</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.length === 0 ? (
                      <tr>
                        <td colSpan={(activeMeta.hasImage ? 5 : 4) + (canManageActiveCol ? 1 : 0)}>
                          <div className="kprc-adm-empty">
                            <p>
                              {search || statusFilter
                                ? "نتیجه‌ای با این فیلتر پیدا نشد"
                                : "هنوز موردی در این بخش ثبت نشده است"}
                            </p>
                            {search || statusFilter ? (
                              <button
                                type="button"
                                className="kprc-adm-act-btn"
                                onClick={() => {
                                  setSearch("");
                                  setStatusFilter("");
                                  setItemOffset(0);
                                }}
                              >
                                پاک کردن فیلترها
                              </button>
                            ) : canManageActiveCol ? (
                              <button
                                type="button"
                                className="kprc-adm-btn-primary"
                                onClick={() => openCreate(activeMeta.key)}
                              >
                                <Icon name="plusCircle" className="w-4 h-4" />
                                <span>افزودن اولین مورد</span>
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredItems.map((item) => {
                        const armed = confirmId === `item:${item.id}`;
                        return (
                          <tr key={item.id}>
                            {activeMeta.hasImage ? (
                              <td>
                                {item.image ? (
                                  <img src={resolveImg(item.image)} alt="" className="kprc-adm-thumb" />
                                ) : (
                                  <span className="kprc-adm-thumb-empty" aria-hidden="true">
                                    —
                                  </span>
                                )}
                              </td>
                            ) : null}
                            <td className="kprc-adm-strong kprc-adm-cell-title">
                              <bdi>{item.title}</bdi>
                            </td>
                            <td>
                              <span className={`kprc-adm-status is-${statusTone(item.status)}`}>
                                <span className="kprc-adm-dot" aria-hidden="true" />
                                {STATUS_LABELS[item.status] ?? item.status}
                              </span>
                            </td>
                            <td className="kprc-adm-num">{faNum(item.priority)}</td>
                            <td className="kprc-adm-muted kprc-adm-num">
                              {formatJalali(item.updatedAt)}
                            </td>
                            {canManageActiveCol ? (
                              <td className="is-end">
                                <div className="kprc-adm-row-acts">
                                  <button
                                    type="button"
                                    className="kprc-adm-act-btn"
                                    onClick={() => openEdit(item)}
                                  >
                                    <Icon name="edit" className="w-3.5 h-3.5" />
                                    <span>ویرایش</span>
                                  </button>
                                  <button
                                    type="button"
                                    className={`kprc-adm-act-btn is-danger${armed ? " is-armed" : ""}`}
                                    onClick={() => removeItem(item.id)}
                                  >
                                    <Icon name="trash" className="w-3.5 h-3.5" />
                                    <span>{armed ? "تأیید حذف" : "حذف"}</span>
                                  </button>
                                </div>
                              </td>
                            ) : null}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                total={itemTotal}
                offset={itemOffset}
                limit={PAGE_SIZE}
                onChangeOffset={setItemOffset}
                unitLabel="مورد"
              />
            </div>
          ) : null}

          {view.kind === "settings" ? (
            <SettingsFormEditor
              settingKey={view.key}
              settingLabel={SETTING_LABELS[view.key]}
              settingJson={settingJson}
              setSettingJson={setSettingJson}
              onSave={saveSetting}
              saving={savingSetting}
              canEdit={canManageSetting(user.permissions, view.key)}
              jsonValid={jsonCheck.ok}
              jsonError={!jsonCheck.ok ? jsonCheck.error : undefined}
              onFormat={formatSettingJson}
              onCopy={() => copyText(settingJson, `set:${view.key}`, "محتوای JSON کپی شد")}
              copied={copiedKey === `set:${view.key}`}
              loading={loading}
              loaded={settingLoadedKey === view.key}
              loadError={settingError || undefined}
            />
          ) : null}

          {view.kind === "submissions" && allowSubmissions ? (
            <SubmissionsPanel
              permissions={user.permissions}
              submissions={submissions}
              total={subTotal}
              offset={subOffset}
              limit={PAGE_SIZE}
              onPageChange={setSubOffset}
              subFilter={subFilter}
              setSubFilter={(val) => {
                setSubFilter(val);
                setSubOffset(0);
              }}
              confirmId={confirmId}
              onInspect={(item) => setActiveSub(item)}
              onChangeStatus={setSubStatus}
              onRemove={removeSub}
            />
          ) : null}

          {view.kind === "uploads" && allowMedia ? (
            <MediaPanel
              permissions={user.permissions}
              uploads={uploads}
              total={uploadTotal}
              offset={uploadOffset}
              limit={PAGE_SIZE}
              onPageChange={setUploadOffset}
              uploadingMedia={uploadingMedia}
              confirmId={confirmId}
              copiedKey={copiedKey}
              onUpload={handleDirectUpload}
              onCopy={copyText}
              onRemove={removeUpload}
            />
          ) : null}

          {view.kind === "trash" && allowTrash ? (
            <TrashPanel
              permissions={user.permissions}
              onNotify={(kind, msg) => show(msg, kind === "ok" ? "success" : "error")}
              onRefreshOverview={loadOverview}
            />
          ) : null}

          {view.kind === "audit" && allowAudit ? <AuditPanel /> : null}

          {view.kind === "roles" && allowRoles ? (
            <RolesPanel
              onNotify={(kind, msg) => show(msg, kind === "ok" ? "success" : "error")}
              onRefreshOverview={loadOverview}
            />
          ) : null}

          {view.kind === "users" && allowUsers ? (
            <UsersPanel
              currentUserId={user.id}
              actorPermissions={user.permissions}
              canOpenRoles={allowRoles}
              onOpenRoles={() => selectView({ kind: "roles" })}
              onNotify={(kind, msg) => show(msg, kind === "ok" ? "success" : "error")}
              onRefreshOverview={loadOverview}
            />
          ) : null}

          {view.kind === "security" ? (
            <SecurityPanel onNotify={(msg, kind) => show(msg, kind)} />
          ) : null}
        </div>
      </main>

      {editing && activeMeta && canManageActiveCol ? (
        <ItemEditorModal
          mode={editing.mode}
          meta={activeMeta}
          formState={formState}
          setFormState={setFormState}
          saving={saving}
          canUpload={canUploadMedia(user.permissions)}
          uploadingField={uploadingField}
          onUploadField={uploadForField}
          onSubmit={saveItem}
          onClose={() => setEditing(null)}
        />
      ) : null}

      {activeSub ? (
        <SubmissionDetailModal
          submission={activeSub}
          permissions={user.permissions}
          confirmId={confirmId}
          onClose={() => setActiveSub(null)}
          onChangeStatus={setSubStatus}
          onRemove={removeSub}
        />
      ) : null}

      {toastNode}
    </div>
  );
}
