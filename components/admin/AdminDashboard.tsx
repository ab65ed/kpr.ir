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
  type FieldDef,
} from "@/lib/cms/collections";
import { formatJalali } from "@/lib/jalali";
import { SettingsFormEditor } from "./SettingsFormEditor";
import { AuditPanel, TrashPanel, UsersPanel } from "./EnterprisePanels";

type AdminUser = {
  id: string;
  username: string;
  displayName: string;
  role: string;
};

type ContentItem = {
  id: string;
  collection: CollectionKey;
  slug: string | null;
  title: string;
  subtitle: string | null;
  summary: string | null;
  body: Record<string, unknown>;
  image: string | null;
  status: string;
  priority: number;
  isFeatured: boolean;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
};

type OverviewData = {
  collections: Record<string, number>;
  trashTotal?: number;
  auditTotal?: number;
  usersTotal?: number;
  submissionsTotal: number;
  submissionsNew: number;
  submissionsByType: Record<string, number>;
  uploadsTotal: number;
  recentSubmissions: SubmissionItem[];
};

type SubmissionItem = {
  id: string;
  formType: string;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  payload: Record<string, unknown>;
  attachmentPath: string | null;
  status: string;
  trackingCode: string;
  createdAt: string;
};

type UploadItem = {
  id: string;
  filename: string;
  url: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

type ActiveView =
  | { kind: "overview" }
  | { kind: "collection"; key: CollectionKey }
  | { kind: "settings"; key: string }
  | { kind: "submissions" }
  | { kind: "uploads" }
  | { kind: "trash" }
  | { kind: "audit" }
  | { kind: "users" }
  | { kind: "security" };

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "فعال",
  DEACTIVE: "غیرفعال",
  INPROGRESS: "در حال انجام",
  RENEWED: "تجدید شده",
  CANCELLED: "باطل شده",
  NEW: "جدید",
  REVIEWED: "بررسی‌شده",
  ARCHIVED: "بایگانی",
};

const GROUP_LABELS: Record<string, string> = {
  content: "محتوای اصلی",
  home: "صفحه اصلی",
  pages: "صفحات سازمانی",
};

const PAYLOAD_KEY_LABELS: Record<string, string> = {
  firstName: "نام",
  lastName: "نام خانوادگی",
  fullName: "نام کامل",
  companyName: "نام شرکت",
  phoneNumber: "شماره تماس",
  email: "ایمیل",
  description: "توضیحات",
  context: "زمینه همکاری",
  jobId: "شناسه شغل",
  auctionId: "شناسه آگهی",
  auctionNumber: "شماره آگهی",
  auctionSubject: "موضوع آگهی",
  nationalCode: "کد ملی",
  nationalID: "کد / شناسه ملی",
  economicCode: "کد اقتصادی",
  address: "نشانی",
};

function faNum(n: number): string {
  return n.toLocaleString("fa-IR");
}

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function statusTone(status: string): "ok" | "warn" | "muted" | "info" {
  if (status === "ACTIVE" || status === "INPROGRESS" || status === "REVIEWED") return "ok";
  if (status === "RENEWED" || status === "NEW") return "info";
  if (status === "CANCELLED" || status === "DEACTIVE") return "warn";
  return "muted";
}

function resolveImg(raw: string): string {
  return raw.startsWith("/") ? raw : `/images/${raw.split("?")[0].split("/").pop()}`;
}

function isWideField(f: FieldDef): boolean {
  return (
    f.key === "title" ||
    f.key === "summary" ||
    f.key === "description" ||
    f.type === "textarea" ||
    f.type === "lines" ||
    f.type === "json" ||
    f.type === "image" ||
    f.type === "file"
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "م";
  if (parts.length === 1) return parts[0].slice(0, 1);
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`;
}

export function AdminDashboard({ initialUser }: { initialUser: AdminUser | null }) {
  const [user, setUser] = useState<AdminUser | null>(initialUser);
  const [view, setView] = useState<ActiveView>({ kind: "overview" });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [navFilter, setNavFilter] = useState("");

  // Login state
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Data state
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [items, setItems] = useState<ContentItem[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(false);

  // Inline 2-step delete confirmation (replaces blocking window.confirm)
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const confirmTimer = useRef<number | null>(null);

  // Editor modal state
  const [editing, setEditing] = useState<{ mode: "create" | "edit"; id?: string } | null>(null);
  const [formState, setFormState] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  // Settings state
  const [settingJson, setSettingJson] = useState("");
  const [savingSetting, setSavingSetting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Submissions state
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [subFilter, setSubFilter] = useState("");
  const [activeSub, setActiveSub] = useState<SubmissionItem | null>(null);

  // Uploads state
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Security state
  const [curPass, setCurPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showSecPass, setShowSecPass] = useState(false);
  const [changingPass, setChangingPass] = useState(false);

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

  // Close active modal or mobile drawer with Escape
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
    async (key: CollectionKey, q = "") => {
      setLoading(true);
      try {
        const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : "";
        const res = await fetch(`/api/admin/items/${key}${qs}`);
        if (!res.ok) return await handleApiError(res, "خطا در دریافت لیست");
        const json = (await res.json()) as { data: ContentItem[] };
        setItems(json.data);
      } finally {
        setLoading(false);
      }
    },
    [handleApiError],
  );

  const loadSetting = useCallback(
    async (key: string) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/settings/${key}`);
        if (!res.ok) return await handleApiError(res, "خطا در دریافت تنظیمات");
        const json = (await res.json()) as { value: unknown };
        setSettingJson(JSON.stringify(json.value, null, 2));
      } finally {
        setLoading(false);
      }
    },
    [handleApiError],
  );

  const loadSubmissions = useCallback(
    async (formType = "") => {
      setLoading(true);
      try {
        const qs = formType ? `?formType=${encodeURIComponent(formType)}` : "";
        const res = await fetch(`/api/admin/submissions${qs}`);
        if (!res.ok) return await handleApiError(res, "خطا در دریافت پیام‌ها");
        const json = (await res.json()) as { data: SubmissionItem[] };
        setSubmissions(json.data);
      } finally {
        setLoading(false);
      }
    },
    [handleApiError],
  );

  const loadUploads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/uploads");
      if (!res.ok) return await handleApiError(res, "خطا در دریافت فایل‌ها");
      const json = (await res.json()) as { data: UploadItem[] };
      setUploads(json.data);
    } finally {
      setLoading(false);
    }
  }, [handleApiError]);

  useEffect(() => {
    if (!user) return;
    if (view.kind === "overview") loadOverview();
    else if (view.kind === "collection") loadCollection(view.key, search);
    else if (view.kind === "settings") loadSetting(view.key);
    else if (view.kind === "submissions") loadSubmissions(subFilter);
    else if (view.kind === "uploads") loadUploads();
  }, [user, view, search, subFilter, loadOverview, loadCollection, loadSetting, loadSubmissions, loadUploads]);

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

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const it of items) map[it.status] = (map[it.status] ?? 0) + 1;
    return map;
  }, [items]);

  const filteredItems = useMemo(
    () => (statusFilter ? items.filter((it) => it.status === statusFilter) : items),
    [items, statusFilter],
  );

  const filteredCollectionGroups = useMemo(() => {
    const q = navFilter.trim().toLowerCase();
    return (["content", "home", "pages"] as const).map((grp) => ({
      grp,
      list: COLLECTIONS.filter(
        (c) => c.group === grp && (!q || c.label.toLowerCase().includes(q) || c.key.includes(q)),
      ),
    }));
  }, [navFilter]);

  const filteredSettings = useMemo(() => {
    const q = navFilter.trim().toLowerCase();
    return Object.entries(SETTING_LABELS).filter(
      ([k, label]) => !q || label.toLowerCase().includes(q) || k.toLowerCase().includes(q),
    );
  }, [navFilter]);

  const distributionBars = useMemo(() => {
    if (!overview) return [];
    const entries = COLLECTIONS.map((c) => ({
      key: c.key,
      label: c.label,
      count: overview.collections[c.key] ?? 0,
    }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
    const max = Math.max(1, entries[0]?.count ?? 1);
    return entries.map((e, idx) => ({ ...e, pct: Math.round((e.count / max) * 100), isLead: idx === 0 }));
  }, [overview]);

  const totalContentCount = useMemo(
    () => (overview ? Object.values(overview.collections).reduce((a, b) => a + b, 0) : 0),
    [overview],
  );

  const doLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setLoggingIn(true);
    setLoginError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const json = (await res.json().catch(() => ({}))) as { user?: AdminUser; error?: string };
      if (!res.ok || !json.user) {
        const msg = json.error || "ورود ناموفق بود";
        setLoginError(msg);
        show(msg, "error");
        return;
      }
      setUser(json.user);
      setPassword("");
      setLoginError("");
      show("ورود انجام شد", "success");
    } finally {
      setLoggingIn(false);
    }
  };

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

  const openEdit = (item: ContentItem) => {
    const meta = COLLECTION_MAP.get(item.collection)!;
    const init: Record<string, unknown> = {};
    for (const f of meta.fields) {
      const raw =
        f.target === "body"
          ? item.body[f.key]
          : (item as unknown as Record<string, unknown>)[f.key];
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
    setEditing({ mode: "edit", id: item.id });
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
      await loadCollection(view.key, search);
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
    await loadCollection(view.key, search);
  };

  const formatSettingJson = () => {
    if (!jsonCheck.ok) return;
    setSettingJson(JSON.stringify(JSON.parse(settingJson), null, 2));
  };

  const saveSetting = async () => {
    if (view.kind !== "settings") return;
    if (!jsonCheck.ok) {
      show("ساختار JSON معتبر نیست", "error");
      return;
    }
    setSavingSetting(true);
    try {
      const res = await fetch(`/api/admin/settings/${view.key}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value: JSON.parse(settingJson) }),
      });
      if (!res.ok) return await handleApiError(res, "خطا در ذخیره تنظیمات");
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
    await loadSubmissions(subFilter);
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
    await loadSubmissions(subFilter);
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
      await loadUploads();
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
    await loadUploads();
  };

  const doChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmPass && newPass !== confirmPass) {
      show("تکرار رمز عبور جدید یکسان نیست", "error");
      return;
    }
    setChangingPass(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: curPass, newPassword: newPass }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        show(json.error || "خطا در تغییر رمز", "error");
        return;
      }
      setCurPass("");
      setNewPass("");
      setConfirmPass("");
      show("رمز عبور تغییر کرد", "success");
    } finally {
      setChangingPass(false);
    }
  };

  // --- Unauthenticated Login Screen ---
  if (!user) {
    return (
      <div className="kprc-adm-login-wrap" dir="rtl" lang="fa">
        <form className="kprc-adm-login-card" onSubmit={doLogin} noValidate>
          <div className="kprc-adm-login-head">
            <img src="/images/logo.png" alt="پتروپالایش کنگان" className="kprc-adm-login-logo" />
            <div>
              <span className="kprc-adm-login-kicker">سامانه پتروپالایش کنگان</span>
              <h1>ورود به مدیریت محتوا</h1>
            </div>
          </div>
          <div className="kprc-adm-login-body">
            {loginError ? (
              <div className="kprc-adm-alert" role="alert">
                {loginError}
              </div>
            ) : null}
            <label className="kprc-adm-field">
              <span>نام کاربری</span>
              <input
                type="text"
                dir="ltr"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </label>
            <label className="kprc-adm-field">
              <span>رمز عبور</span>
              <div className="kprc-adm-input-wrap">
                <input
                  type={showLoginPass ? "text" : "password"}
                  dir="ltr"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="رمز عبور"
                  required
                />
                <button
                  type="button"
                  className="kprc-adm-input-btn"
                  aria-label={showLoginPass ? "مخفی کردن رمز" : "نمایش رمز"}
                  onClick={() => setShowLoginPass((v) => !v)}
                >
                  <Icon name="eye" className="w-4 h-4" />
                </button>
              </div>
            </label>
            <button type="submit" className="kprc-adm-btn-primary w-full" disabled={loggingIn}>
              {loggingIn ? <Icon name="spinner" className="w-4 h-4 kprc-adm-spin" /> : null}
              <span>{loggingIn ? "در حال بررسی" : "ورود به داشبورد"}</span>
            </button>
            <Link href="/" className="kprc-adm-back-home">
              <Icon name="chevronLeft" className="w-4 h-4 kprc-adm-flip" />
              <span>بازگشت به وب‌سایت</span>
            </Link>
          </div>
        </form>
        {toastNode}
      </div>
    );
  }

  const activeMeta = view.kind === "collection" ? COLLECTION_MAP.get(view.key) : undefined;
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
                  : view.kind === "users"
                    ? "دسترسی‌ها و نقش‌ها"
                    : "حساب کاربری";

  const selectView = (next: ActiveView) => {
    setView(next);
    setSearch("");
    setStatusFilter("");
    setConfirmId(null);
    setEditing(null);
    setActiveSub(null);
    setSidebarOpen(false);
  };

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
              {user.role === "admin" ? (
                <button
                  type="button"
                  className={`kprc-adm-nav-item${view.kind === "users" ? " is-active" : ""}`}
                  aria-current={view.kind === "users" ? "page" : undefined}
                  onClick={() => selectView({ kind: "users" })}
                >
                  <span className="kprc-adm-nav-lead">
                    <Icon name="key" className="kprc-adm-nav-ic" />
                    <span>کاربران و نقش‌ها</span>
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
                {view.kind === "users" && "مدیریت کاربران و نقش‌ها (RBAC)"}
                {view.kind === "security" && "امنیت و رمز عبور"}
              </h1>
            </div>
          </div>

          <div className="kprc-adm-topbar-end">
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
          {/* OVERVIEW */}
          {view.kind === "overview" && overview ? (
            <div className="kprc-adm-stack">
              <div className="kprc-adm-kpis">
                <button
                  type="button"
                  className={`kprc-adm-kpi${overview.submissionsNew > 0 ? " is-alert" : ""}`}
                  onClick={() => selectView({ kind: "submissions" })}
                >
                  <span className="kprc-adm-kpi-label">در انتظار بررسی</span>
                  <strong className="kprc-adm-kpi-val">{faNum(overview.submissionsNew)}</strong>
                  <span className="kprc-adm-kpi-meta">
                    از کل {faNum(overview.submissionsTotal)} پیام دریافتی
                  </span>
                </button>
                <div className="kprc-adm-kpi">
                  <span className="kprc-adm-kpi-label">کل رکوردهای محتوا</span>
                  <strong className="kprc-adm-kpi-val">{faNum(totalContentCount)}</strong>
                  <span className="kprc-adm-kpi-meta">{faNum(COLLECTIONS.length)} کالکشن فعال</span>
                </div>
                <button
                  type="button"
                  className="kprc-adm-kpi"
                  onClick={() => selectView({ kind: "collection", key: "events" })}
                >
                  <span className="kprc-adm-kpi-label">اخبار و رویدادها</span>
                  <strong className="kprc-adm-kpi-val">{faNum(overview.collections.events ?? 0)}</strong>
                  <span className="kprc-adm-kpi-meta">منتشرشده در سایت</span>
                </button>
                <button
                  type="button"
                  className="kprc-adm-kpi"
                  onClick={() => selectView({ kind: "collection", key: "auctions" })}
                >
                  <span className="kprc-adm-kpi-label">مناقصات و مزایدات</span>
                  <strong className="kprc-adm-kpi-val">{faNum(overview.collections.auctions ?? 0)}</strong>
                  <span className="kprc-adm-kpi-meta">کل آگهی‌های ثبت‌شده</span>
                </button>
                <button
                  type="button"
                  className="kprc-adm-kpi"
                  onClick={() => selectView({ kind: "uploads" })}
                >
                  <span className="kprc-adm-kpi-label">فایل‌های رسانه</span>
                  <strong className="kprc-adm-kpi-val">{faNum(overview.uploadsTotal)}</strong>
                  <span className="kprc-adm-kpi-meta">تصاویر و پیوست‌ها</span>
                </button>
              </div>

              <div className="kprc-adm-ov-grid">
                <section className="kprc-adm-card" aria-label="توزیع محتوای پایگاه داده">
                  <div className="kprc-adm-card-head">
                    <div>
                      <h2>توزیع محتوای سایت</h2>
                      <p className="kprc-adm-sub">پرحجم‌ترین بخش‌ها بر اساس رکوردهای زنده SQLite</p>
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
                    {COLLECTIONS.filter((c) => c.group === "content").map((c) => (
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
                    <p>هنوز فرمی از سمت کاربران ثبت نشده است</p>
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
            </div>
          ) : null}

          {/* COLLECTION CRUD */}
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
                      onChange={(e) => setSearch(e.target.value)}
                    />
                    {search ? (
                      <button
                        type="button"
                        className="kprc-adm-search-clear"
                        aria-label="پاک کردن جستجو"
                        onClick={() => setSearch("")}
                      >
                        <Icon name="x" className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                  <span className="kprc-adm-count-meta">{faNum(filteredItems.length)} مورد</span>
                </div>

                <button
                  type="button"
                  className="kprc-adm-btn-primary"
                  onClick={() => openCreate(activeMeta.key)}
                >
                  <Icon name="plusCircle" className="w-4 h-4" />
                  <span>افزودن مورد</span>
                </button>
              </div>

              {Object.keys(statusCounts).length > 1 ? (
                <div className="kprc-adm-chips" role="tablist" aria-label="فیلتر وضعیت">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={statusFilter === ""}
                    className={`kprc-adm-chip${statusFilter === "" ? " is-active" : ""}`}
                    onClick={() => setStatusFilter("")}
                  >
                    همه <span>{faNum(items.length)}</span>
                  </button>
                  {Object.entries(statusCounts).map(([st, cnt]) => (
                    <button
                      key={st}
                      type="button"
                      role="tab"
                      aria-selected={statusFilter === st}
                      className={`kprc-adm-chip${statusFilter === st ? " is-active" : ""}`}
                      onClick={() => setStatusFilter(st)}
                    >
                      {STATUS_LABELS[st] ?? st} <span>{faNum(cnt)}</span>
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
                      <th className="is-end">عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.length === 0 ? (
                      <tr>
                        <td colSpan={activeMeta.hasImage ? 6 : 5}>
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
                                }}
                              >
                                پاک کردن فیلترها
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="kprc-adm-btn-primary"
                                onClick={() => openCreate(activeMeta.key)}
                              >
                                <Icon name="plusCircle" className="w-4 h-4" />
                                <span>افزودن اولین مورد</span>
                              </button>
                            )}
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
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {/* SETTINGS FORM-DRIVEN EDITOR */}
          {view.kind === "settings" ? (
            <SettingsFormEditor
              settingKey={view.key}
              settingLabel={SETTING_LABELS[view.key]}
              settingJson={settingJson}
              setSettingJson={setSettingJson}
              onSave={saveSetting}
              saving={savingSetting}
              canEdit={user.role === "admin" || user.role === "editor"}
              jsonValid={jsonCheck.ok}
              jsonError={!jsonCheck.ok ? jsonCheck.error : undefined}
              onFormat={formatSettingJson}
              onCopy={() => copyText(settingJson, `set:${view.key}`, "محتوای JSON کپی شد")}
              copied={copiedKey === `set:${view.key}`}
            />
          ) : null}

          {/* SUBMISSIONS INBOX */}
          {view.kind === "submissions" ? (
            <div className="kprc-adm-card">
              <div className="kprc-adm-card-head">
                <div className="kprc-adm-chips" role="tablist" aria-label="فیلتر نوع فرم">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={subFilter === ""}
                    className={`kprc-adm-chip${subFilter === "" ? " is-active" : ""}`}
                    onClick={() => setSubFilter("")}
                  >
                    همه فرم‌ها
                  </button>
                  {Object.entries(FORM_TYPE_LABELS).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      role="tab"
                      aria-selected={subFilter === k}
                      className={`kprc-adm-chip${subFilter === k ? " is-active" : ""}`}
                      onClick={() => setSubFilter(k)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <span className="kprc-adm-count-meta">{faNum(submissions.length)} رکورد</span>
              </div>
              <div className="kprc-adm-table-wrap">
                <table className="kprc-adm-table">
                  <thead>
                    <tr>
                      <th>نوع فرم</th>
                      <th>نام / شرکت</th>
                      <th>تماس</th>
                      <th>کد رهگیری</th>
                      <th>وضعیت</th>
                      <th>تاریخ</th>
                      <th className="is-end">عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.length === 0 ? (
                      <tr>
                        <td colSpan={7}>
                          <div className="kprc-adm-empty">
                            <Icon name="mail" className="kprc-adm-empty-ic" />
                            <p>درخواستی در این بخش ثبت نشده است</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      submissions.map((s) => {
                        const armed = confirmId === `sub:${s.id}`;
                        return (
                          <tr key={s.id}>
                            <td className="kprc-adm-strong">
                              {FORM_TYPE_LABELS[s.formType] ?? s.formType}
                            </td>
                            <td>
                              <bdi>{s.fullName || "—"}</bdi>
                            </td>
                            <td>
                              <bdi dir="ltr" className="kprc-adm-mono">
                                {s.phone || s.email || "—"}
                              </bdi>
                            </td>
                            <td>
                              <bdi dir="ltr" className="kprc-adm-mono">
                                {s.trackingCode}
                              </bdi>
                            </td>
                            <td>
                              <select
                                className={`kprc-adm-mini-select is-${statusTone(s.status)}`}
                                aria-label={`وضعیت ${s.trackingCode}`}
                                value={s.status}
                                onChange={(e) => setSubStatus(s.id, e.target.value)}
                              >
                                <option value="NEW">جدید</option>
                                <option value="REVIEWED">بررسی‌شده</option>
                                <option value="ARCHIVED">بایگانی</option>
                              </select>
                            </td>
                            <td className="kprc-adm-muted kprc-adm-num">
                              {formatJalali(s.createdAt)}
                            </td>
                            <td className="is-end">
                              <div className="kprc-adm-row-acts">
                                <button
                                  type="button"
                                  className="kprc-adm-act-btn"
                                  onClick={() => setActiveSub(s)}
                                >
                                  جزئیات
                                </button>
                                <button
                                  type="button"
                                  className={`kprc-adm-act-btn is-danger${armed ? " is-armed" : ""}`}
                                  onClick={() => removeSub(s.id)}
                                >
                                  {armed ? "تأیید حذف" : "حذف"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {/* MEDIA LIBRARY */}
          {view.kind === "uploads" ? (
            <div className="kprc-adm-card">
              <div className="kprc-adm-card-head">
                <div>
                  <h2>فایل‌ها و تصاویر بارگذاری‌شده</h2>
                  <p className="kprc-adm-sub">حداکثر حجم مجاز ۱۰ مگابایت — تصویر، PDF و Word</p>
                </div>
                <label className="kprc-adm-btn-primary cursor-pointer">
                  <Icon name="upload" className="w-4 h-4" />
                  <span>{uploadingMedia ? "در حال آپلود" : "آپلود فایل"}</span>
                  <input
                    type="file"
                    hidden
                    accept=".jpg,.jpeg,.png,.webp,.gif,.svg,.pdf,.doc,.docx"
                    onChange={(e) => handleDirectUpload(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <label
                className={`kprc-adm-dropzone${dragOver ? " is-over" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  handleDirectUpload(e.dataTransfer.files?.[0] ?? null);
                }}
              >
                <Icon name="upload" className="w-5 h-5" />
                <span>فایل را اینجا رها کنید یا برای انتخاب کلیک نمایید</span>
                <input
                  type="file"
                  hidden
                  accept=".jpg,.jpeg,.png,.webp,.gif,.svg,.pdf,.doc,.docx"
                  onChange={(e) => handleDirectUpload(e.target.files?.[0] ?? null)}
                />
              </label>

              {uploads.length === 0 ? (
                <div className="kprc-adm-empty">
                  <p>هنوز فایلی از طریق پنل مدیریت آپلود نشده است</p>
                </div>
              ) : (
                <div className="kprc-adm-media-grid">
                  {uploads.map((u) => {
                    const ext = u.originalName.split(".").pop()?.toUpperCase() || "FILE";
                    const armed = confirmId === `up:${u.id}`;
                    return (
                      <div key={u.id} className="kprc-adm-media-tile">
                        <div className="kprc-adm-media-stage">
                          {u.mimeType.startsWith("image/") ? (
                            <img src={u.url} alt={u.originalName} className="kprc-adm-media-img" />
                          ) : (
                            <div className="kprc-adm-media-file">
                              <Icon name="download" className="w-6 h-6" />
                            </div>
                          )}
                          <span className="kprc-adm-mime-tag">{ext}</span>
                        </div>
                        <div className="kprc-adm-media-meta">
                          <strong className="kprc-adm-truncate">
                            <bdi>{u.originalName}</bdi>
                          </strong>
                          <span className="kprc-adm-mono kprc-adm-muted" dir="ltr">
                            {fmtSize(u.sizeBytes)}
                          </span>
                          <div className="kprc-adm-row-acts">
                            <button
                              type="button"
                              className="kprc-adm-act-btn is-grow"
                              onClick={() => copyText(u.url, `up:${u.id}`, "آدرس فایل کپی شد")}
                            >
                              <Icon
                                name={copiedKey === `up:${u.id}` ? "check" : "copy"}
                                className="w-3.5 h-3.5"
                              />
                              <span>{copiedKey === `up:${u.id}` ? "کپی شد" : "کپی لینک"}</span>
                            </button>
                            <button
                              type="button"
                              className={`kprc-adm-act-btn is-danger${armed ? " is-armed" : ""}`}
                              aria-label="حذف فایل"
                              onClick={() => removeUpload(u.id)}
                            >
                              {armed ? "تأیید" : <Icon name="trash" className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {/* SECURITY */}
          {view.kind === "trash" ? (
            <TrashPanel
              userRole={user.role}
              onNotify={(kind, msg) => show(msg, kind === "ok" ? "success" : "error")}
              onRefreshOverview={loadOverview}
            />
          ) : null}

          {view.kind === "audit" ? <AuditPanel /> : null}

          {view.kind === "users" && user.role === "admin" ? (
            <UsersPanel
              currentUserId={user.id}
              onNotify={(kind, msg) => show(msg, kind === "ok" ? "success" : "error")}
              onRefreshOverview={loadOverview}
            />
          ) : null}

          {view.kind === "security" ? (
            <form className="kprc-adm-card kprc-adm-narrow" onSubmit={doChangePassword}>
              <div className="kprc-adm-card-head">
                <div>
                  <h2>تغییر رمز عبور مدیر</h2>
                  <p className="kprc-adm-sub">رمز عبور با الگوریتم scrypt و salt یکتا ذخیره می‌شود</p>
                </div>
              </div>
              <div className="kprc-adm-pad kprc-adm-stack-sm">
                <label className="kprc-adm-field">
                  <span>رمز عبور فعلی</span>
                  <div className="kprc-adm-input-wrap">
                    <input
                      type={showSecPass ? "text" : "password"}
                      dir="ltr"
                      autoComplete="current-password"
                      value={curPass}
                      onChange={(e) => setCurPass(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="kprc-adm-input-btn"
                      aria-label={showSecPass ? "مخفی کردن رمز" : "نمایش رمز"}
                      onClick={() => setShowSecPass((v) => !v)}
                    >
                      <Icon name="eye" className="w-4 h-4" />
                    </button>
                  </div>
                </label>
                <label className="kprc-adm-field">
                  <span>رمز عبور جدید</span>
                  <input
                    type={showSecPass ? "text" : "password"}
                    dir="ltr"
                    minLength={8}
                    autoComplete="new-password"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    required
                  />
                  <span
                    className={`kprc-adm-hint${newPass.length >= 8 ? " is-ok" : ""}`}
                  >
                    حداقل {faNum(8)} کاراکتر ({faNum(newPass.length)} کاراکتر وارد شده)
                  </span>
                </label>
                <label className="kprc-adm-field">
                  <span>تکرار رمز عبور جدید</span>
                  <input
                    type={showSecPass ? "text" : "password"}
                    dir="ltr"
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    required
                  />
                  {confirmPass ? (
                    <span
                      className={`kprc-adm-hint${confirmPass === newPass ? " is-ok" : " is-warn"}`}
                    >
                      {confirmPass === newPass ? "رمز عبور مطابقت دارد" : "رمزها یکسان نیستند"}
                    </span>
                  ) : null}
                </label>
                <div>
                  <button
                    type="submit"
                    className="kprc-adm-btn-primary"
                    disabled={changingPass || (confirmPass.length > 0 && confirmPass !== newPass)}
                  >
                    {changingPass ? "در حال ذخیره" : "ثبت رمز جدید"}
                  </button>
                </div>
              </div>
            </form>
          ) : null}
        </div>
      </main>

      {/* ITEM EDITOR MODAL */}
      {editing && activeMeta ? (
        <div
          className="kprc-adm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={editing.mode === "create" ? `افزودن به ${activeMeta.label}` : `ویرایش ${activeMeta.label}`}
          onClick={() => setEditing(null)}
        >
          <form
            className="kprc-adm-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveItem}
          >
            <div className="kprc-adm-modal-head">
              <h2>
                {editing.mode === "create"
                  ? `افزودن به ${activeMeta.label}`
                  : `ویرایش ${activeMeta.label}`}
              </h2>
              <button
                type="button"
                aria-label="بستن"
                className="kprc-adm-modal-close"
                onClick={() => setEditing(null)}
              >
                <Icon name="x" className="w-5 h-5" />
              </button>
            </div>
            <div className="kprc-adm-modal-body">
              <div className="kprc-adm-form-grid">
                {activeMeta.fields.map((f: FieldDef) => (
                  <div
                    key={f.key}
                    className={`kprc-adm-field${isWideField(f) ? " is-full" : ""}`}
                  >
                    <span>{f.label}</span>
                    {f.type === "textarea" || f.type === "lines" || f.type === "json" ? (
                      <textarea
                        rows={f.type === "json" ? 6 : 4}
                        dir={f.type === "json" ? "ltr" : f.dir}
                        placeholder={f.placeholder}
                        value={String(formState[f.key] ?? "")}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, [f.key]: e.target.value }))
                        }
                      />
                    ) : f.type === "select" ? (
                      <select
                        value={String(formState[f.key] ?? "")}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, [f.key]: e.target.value }))
                        }
                      >
                        {(f.options ?? []).map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : f.type === "boolean" ? (
                      <label className="kprc-adm-check">
                        <input
                          type="checkbox"
                          checked={Boolean(formState[f.key])}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, [f.key]: e.target.checked }))
                          }
                        />
                        <span>فعال</span>
                      </label>
                    ) : f.type === "image" || f.type === "file" ? (
                      <div className="kprc-adm-stack-xs">
                        <div className="kprc-adm-upload-row">
                          <input
                            type="text"
                            dir="ltr"
                            placeholder="/api/uploads/... یا /images/..."
                            value={String(formState[f.key] ?? "")}
                            onChange={(e) =>
                              setFormState((p) => ({ ...p, [f.key]: e.target.value }))
                            }
                          />
                          {formState[f.key] ? (
                            <button
                              type="button"
                              className="kprc-adm-act-btn"
                              aria-label="پاک کردن آدرس فایل"
                              onClick={() => setFormState((p) => ({ ...p, [f.key]: "" }))}
                            >
                              <Icon name="x" className="w-3.5 h-3.5" />
                            </button>
                          ) : null}
                          <label className="kprc-adm-act-btn cursor-pointer kprc-adm-shrink-0">
                            <Icon name="upload" className="w-3.5 h-3.5" />
                            <span>{uploadingField === f.key ? "صبر کنید" : "آپلود"}</span>
                            <input
                              type="file"
                              hidden
                              accept={
                                f.type === "image"
                                  ? ".jpg,.jpeg,.png,.webp,.gif,.svg"
                                  : ".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx"
                              }
                              onChange={(e) => uploadForField(f.key, e.target.files?.[0] ?? null)}
                            />
                          </label>
                        </div>
                        {f.type === "image" && formState[f.key] ? (
                          <img
                            src={resolveImg(String(formState[f.key]))}
                            alt=""
                            className="kprc-adm-preview"
                          />
                        ) : null}
                      </div>
                    ) : (
                      <input
                        type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                        dir={f.dir}
                        placeholder={f.placeholder}
                        value={String(formState[f.key] ?? "")}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, [f.key]: e.target.value }))
                        }
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="kprc-adm-modal-foot">
              <button type="button" className="kprc-adm-act-btn" onClick={() => setEditing(null)}>
                انصراف
              </button>
              <button type="submit" className="kprc-adm-btn-primary" disabled={saving}>
                {saving ? "در حال ذخیره" : "ذخیره تغییرات"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* SUBMISSION DETAIL MODAL */}
      {activeSub ? (
        <div
          className="kprc-adm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`جزئیات ${activeSub.trackingCode}`}
          onClick={() => setActiveSub(null)}
        >
          <div className="kprc-adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="kprc-adm-modal-head">
              <div>
                <h2>{FORM_TYPE_LABELS[activeSub.formType] ?? activeSub.formType}</h2>
                <bdi dir="ltr" className="kprc-adm-modal-code">
                  {activeSub.trackingCode}
                </bdi>
              </div>
              <button
                type="button"
                aria-label="بستن"
                className="kprc-adm-modal-close"
                onClick={() => setActiveSub(null)}
              >
                <Icon name="x" className="w-5 h-5" />
              </button>
            </div>
            <div className="kprc-adm-modal-body">
              <div className="kprc-adm-kv-grid">
                <div className="kprc-adm-kv">
                  <span>نام / شرکت</span>
                  <strong><bdi>{activeSub.fullName || "—"}</bdi></strong>
                </div>
                <div className="kprc-adm-kv">
                  <span>تلفن</span>
                  <strong><bdi dir="ltr" className="kprc-adm-mono">{activeSub.phone || "—"}</bdi></strong>
                </div>
                <div className="kprc-adm-kv">
                  <span>ایمیل</span>
                  <strong><bdi dir="ltr" className="kprc-adm-mono">{activeSub.email || "—"}</bdi></strong>
                </div>
                <div className="kprc-adm-kv">
                  <span>تاریخ ثبت</span>
                  <strong className="kprc-adm-num">{formatJalali(activeSub.createdAt)}</strong>
                </div>
              </div>

              {activeSub.attachmentPath ? (
                <a
                  href={activeSub.attachmentPath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kprc-adm-act-btn kprc-adm-attach"
                >
                  <Icon name="download" className="w-4 h-4" />
                  <span>دانلود فایل پیوست</span>
                </a>
              ) : null}

              <div className="kprc-adm-kv-list">
                {Object.entries(activeSub.payload).map(([k, v]) => (
                  <div key={k} className="kprc-adm-kv-row">
                    <span>{PAYLOAD_KEY_LABELS[k] ?? k}</span>
                    <div>
                      <bdi>{typeof v === "object" ? JSON.stringify(v) : String(v ?? "—")}</bdi>
                    </div>
                  </div>
                ))}
              </div>

              <details className="kprc-adm-raw-details">
                <summary>نمایش JSON خام</summary>
                <pre className="kprc-adm-json" dir="ltr">
                  {JSON.stringify(activeSub.payload, null, 2)}
                </pre>
              </details>
            </div>
            <div className="kprc-adm-modal-foot is-split">
              <select
                className={`kprc-adm-mini-select is-${statusTone(activeSub.status)}`}
                value={activeSub.status}
                onChange={(e) => setSubStatus(activeSub.id, e.target.value)}
              >
                <option value="NEW">جدید</option>
                <option value="REVIEWED">بررسی‌شده</option>
                <option value="ARCHIVED">بایگانی</option>
              </select>
              <div className="kprc-adm-row-acts">
                <button
                  type="button"
                  className={`kprc-adm-act-btn is-danger${confirmId === `sub:${activeSub.id}` ? " is-armed" : ""}`}
                  onClick={() => removeSub(activeSub.id)}
                >
                  {confirmId === `sub:${activeSub.id}` ? "تأیید حذف" : "حذف"}
                </button>
                <button type="button" className="kprc-adm-act-btn" onClick={() => setActiveSub(null)}>
                  بستن
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {toastNode}
    </div>
  );
}
