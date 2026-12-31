"use client";

import { useCallback, useEffect, useState } from "react";
import { COLLECTION_MAP, type CollectionKey } from "@/lib/cms/collections";
import {
  canManageCollection,
  canPurgeTrash,
  canRestoreTrash,
  type RoleDefinition,
  type RolePermissions,
} from "@/lib/cms/permissions";
import { formatJalaliFull } from "@/lib/jalali";

const ACTION_LABELS: Record<string, string> = {
  ITEM_CREATE: "ایجاد آیتم",
  ITEM_UPDATE: "ویرایش آیتم",
  ITEM_TRASH: "انتقال به سطل زباله",
  ITEM_RESTORE: "بازیابی از سطل زباله",
  ITEM_PURGE: "حذف دائم",
  SETTING_UPDATE: "تغییر تنظیمات",
  SUBMISSION_STATUS: "تغییر وضعیت فرم",
  SUBMISSION_DELETE: "حذف فرم",
  UPLOAD_CREATE: "آپلود فایل",
  UPLOAD_DELETE: "حذف فایل",
  USER_CREATE: "ایجاد کاربر",
  USER_UPDATE: "ویرایش کاربر",
  USER_DELETE: "حذف کاربر",
  ROLE_CREATE: "تعریف نقش جدید",
  ROLE_UPDATE: "تغییر سطوح دسترسی نقش",
  ROLE_DELETE: "حذف نقش سفارشی",
};

type TrashItem = {
  id: string;
  collection: CollectionKey;
  title: string;
  deletedAt: string | null;
};

type AuditLog = {
  id: string;
  username: string | null;
  displayName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: string;
};

type AdminUserRow = {
  id: string;
  username: string;
  displayName: string;
  role: string;
  roleName: string;
  isActive: boolean;
  createdAt: string;
};

export function TrashPanel({
  permissions,
  onNotify,
  onRefreshOverview,
}: {
  permissions: RolePermissions;
  onNotify: (kind: "ok" | "err", msg: string) => void;
  onRefreshOverview: () => void;
}) {
  const [items, setItems] = useState<TrashItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/trash");
      const json = (await res.json().catch(() => ({}))) as { data?: TrashItem[] };
      if (res.ok && json.data) setItems(json.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const restore = async (item: TrashItem) => {
    const res = await fetch(`/api/admin/trash/${item.collection}/${item.id}`, { method: "POST" });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return onNotify("err", json.error || "خطا در بازیابی آیتم");
    onNotify("ok", `«${item.title}» با موفقیت بازیابی شد`);
    load();
    onRefreshOverview();
  };

  const purge = async (item: TrashItem) => {
    if (!window.confirm(`حذف دائم «${item.title}»؟ این عملیات غیرقابل بازگشت است.`)) return;
    const res = await fetch(`/api/admin/trash/${item.collection}/${item.id}`, { method: "DELETE" });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return onNotify("err", json.error || "خطا در حذف دائم");
    onNotify("ok", `«${item.title}» برای همیشه حذف شد`);
    load();
    onRefreshOverview();
  };

  return (
    <div className="kprc-adm-card">
      <div className="kprc-adm-card-head">
        <div>
          <h2>سطل زباله و بازیابی محتوا</h2>
          <p className="kprc-adm-sub">تمام آیتم‌های حذف‌شده در بخش‌های مجاز شما ابتدا اینجا نگهداری می‌شوند</p>
        </div>
        <span className="kprc-adm-count-meta">{items.length.toLocaleString("fa-IR")} مورد</span>
      </div>
      <div className="kprc-adm-table-wrap">
        <table className="kprc-adm-table">
          <thead>
            <tr>
              <th>عنوان</th>
              <th>بخش</th>
              <th>تاریخ حذف</th>
              <th className="is-end">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="kprc-adm-empty">در حال بارگذاری...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={4} className="kprc-adm-empty">سطل زباله خالی است.</td></tr>
            ) : (
              items.map((item) => {
                const canManageCol = canManageCollection(permissions, item.collection);
                const allowRestore = canRestoreTrash(permissions) && canManageCol;
                const allowPurge = canPurgeTrash(permissions) && canManageCol;
                return (
                  <tr key={`${item.collection}-${item.id}`}>
                    <td className="kprc-adm-cell-title font-bold">{item.title}</td>
                    <td>{COLLECTION_MAP.get(item.collection)?.label ?? item.collection}</td>
                    <td>{item.deletedAt ? formatJalaliFull(item.deletedAt) : "—"}</td>
                    <td className="is-end">
                      <div className="kprc-adm-row-acts justify-end">
                        {allowRestore ? (
                          <button type="button" className="kprc-adm-act-btn" onClick={() => restore(item)}>
                            بازیابی
                          </button>
                        ) : null}
                        {allowPurge ? (
                          <button type="button" className="kprc-adm-act-btn is-danger" onClick={() => purge(item)}>
                            حذف دائم
                          </button>
                        ) : null}
                        {!allowRestore && !allowPurge ? (
                          <span className="kprc-adm-sub">فقط مشاهده</span>
                        ) : null}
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
  );
}

export function AuditPanel() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [action, setAction] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = action ? `?action=${encodeURIComponent(action)}` : "";
      const res = await fetch(`/api/admin/audit${qs}`);
      const json = (await res.json().catch(() => ({}))) as { data?: AuditLog[] };
      if (res.ok && json.data) setLogs(json.data);
    } finally {
      setLoading(false);
    }
  }, [action]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="kprc-adm-card">
      <div className="kprc-adm-card-head">
        <div>
          <h2>گزارش ممیزی و تاریخچه عملیات (Audit Log)</h2>
          <p className="kprc-adm-sub">ردیابی کامل ایجاد، ویرایش، بازیابی، مدیریت کاربران و تغییرات نقش‌های دسترسی</p>
        </div>
        <select
          className="kprc-adm-input max-w-56"
          aria-label="فیلتر نوع عملیات"
          value={action}
          onChange={(e) => setAction(e.target.value)}
        >
          <option value="">همه عملیات‌ها</option>
          {Object.entries(ACTION_LABELS).map(([k, lbl]) => (
            <option key={k} value={k}>{lbl}</option>
          ))}
        </select>
      </div>
      <div className="kprc-adm-table-wrap">
        <table className="kprc-adm-table">
          <thead>
            <tr>
              <th>عملیات</th>
              <th>شرح رویداد</th>
              <th>کاربر</th>
              <th>زمان</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="kprc-adm-empty">در حال بارگذاری...</td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan={4} className="kprc-adm-empty">هنوز رویدادی ثبت نشده است.</td></tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td>
                    <span className="kprc-adm-status is-ok">{ACTION_LABELS[log.action] ?? log.action}</span>
                  </td>
                  <td className="kprc-adm-cell-title">{log.summary}</td>
                  <td>{log.displayName || log.username || "سیستم"}</td>
                  <td className="whitespace-nowrap">{formatJalaliFull(log.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function UsersPanel({
  currentUserId,
  canOpenRoles,
  onOpenRoles,
  onNotify,
  onRefreshOverview,
}: {
  currentUserId: string;
  canOpenRoles?: boolean;
  onOpenRoles?: () => void;
  onNotify: (kind: "ok" | "err", msg: string) => void;
  onRefreshOverview: () => void;
}) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ username: "", displayName: "", password: "", role: "editor" });
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, rRes] = await Promise.all([
        fetch("/api/admin/users"),
        fetch("/api/admin/roles"),
      ]);
      const uJson = (await uRes.json().catch(() => ({}))) as {
        data?: AdminUserRow[];
        error?: string;
      };
      const rJson = (await rRes.json().catch(() => ({}))) as {
        data?: RoleDefinition[];
      };
      if (uRes.ok && uJson.data) setUsers(uJson.data);
      else onNotify("err", uJson.error || "خطا در دریافت لیست کاربران");
      if (rRes.ok && rJson.data) setRoles(rJson.data);
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) return onNotify("err", json.error || "خطا در ایجاد کاربر");
      setForm({ username: "", displayName: "", password: "", role: roles[1]?.slug ?? "editor" });
      onNotify("ok", "کاربر جدید با موفقیت ایجاد شد");
      load();
      onRefreshOverview();
    } finally {
      setSubmitting(false);
    }
  };

  const patchUser = async (id: string, patch: Partial<{ role: string; isActive: boolean }>) => {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return onNotify("err", json.error || "خطا در تغییر اطلاعات کاربر");
    onNotify("ok", "تغییرات دسترسی ذخیره شد");
    load();
    onRefreshOverview();
  };

  const removeUser = async (u: AdminUserRow) => {
    if (!window.confirm(`کاربر «${u.username}» حذف شود؟`)) return;
    const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return onNotify("err", json.error || "خطا در حذف کاربر");
    onNotify("ok", "کاربر حذف شد");
    load();
    onRefreshOverview();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="kprc-adm-card">
        <div className="kprc-adm-card-head">
          <div>
            <h2>افزودن کاربر جدید و انتساب نقش (RBAC)</h2>
            <p className="kprc-adm-sub">
              انتساب هر یک از نقش‌های پیش‌فرض یا نقش‌های سفارشی تعریف‌شده در ماتریس دسترسی‌ها
            </p>
          </div>
          {canOpenRoles && onOpenRoles ? (
            <button type="button" className="kprc-adm-act-btn" onClick={onOpenRoles}>
              تعریف و ویرایش نقش‌ها
            </button>
          ) : null}
        </div>
        <form onSubmit={handleCreate} className="kprc-adm-pad">
          <div className="kprc-adm-form-grid">
            <label className="kprc-adm-field">
              <span>نام کاربری (انگلیسی)</span>
              <input
                type="text"
                className="kprc-adm-input"
                dir="ltr"
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </label>
            <label className="kprc-adm-field">
              <span>نام و سمت نمایشی</span>
              <input
                type="text"
                className="kprc-adm-input"
                required
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              />
            </label>
            <label className="kprc-adm-field">
              <span>رمز عبور (حداقل ۸ کاراکتر)</span>
              <input
                type="password"
                className="kprc-adm-input"
                dir="ltr"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </label>
            <label className="kprc-adm-field">
              <span>نقش و سطح دسترسی</span>
              <select
                className="kprc-adm-input"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                {roles.map((r) => (
                  <option key={r.slug} value={r.slug}>
                    {r.name}{r.isSystem ? "" : " (سفارشی)"}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-4">
            <button type="submit" className="kprc-adm-btn-primary" disabled={submitting}>
              {submitting ? "در حال ایجاد..." : "ایجاد کاربر"}
            </button>
          </div>
        </form>
      </div>

      <div className="kprc-adm-card">
        <div className="kprc-adm-card-head">
          <h2>فهرست کاربران سامانه</h2>
          <span className="kprc-adm-count-meta">{users.length.toLocaleString("fa-IR")} کاربر</span>
        </div>
        <div className="kprc-adm-table-wrap">
          <table className="kprc-adm-table">
            <thead>
              <tr>
                <th>نام نمایشی</th>
                <th>نام کاربری</th>
                <th>نقش دسترسی</th>
                <th>وضعیت</th>
                <th className="is-end">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="kprc-adm-empty">در حال بارگذاری...</td></tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr key={u.id}>
                      <td className="font-bold">
                        {u.displayName} {isSelf ? <span className="kprc-adm-cnt">شما</span> : null}
                      </td>
                      <td dir="ltr">{u.username}</td>
                      <td>
                        <select
                          className="kprc-adm-input max-w-52"
                          disabled={isSelf}
                          value={u.role}
                          onChange={(e) => patchUser(u.id, { role: e.target.value })}
                        >
                          {roles.map((r) => (
                            <option key={r.slug} value={r.slug}>
                              {r.name}{r.isSystem ? "" : " (سفارشی)"}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span className={`kprc-adm-status ${u.isActive ? "is-ok" : "is-warn"}`}>
                          {u.isActive ? "فعال" : "غیرفعال"}
                        </span>
                      </td>
                      <td className="is-end">
                        <div className="kprc-adm-row-acts justify-end">
                          {!isSelf ? (
                            <>
                              <button
                                type="button"
                                className="kprc-adm-act-btn"
                                onClick={() => patchUser(u.id, { isActive: !u.isActive })}
                              >
                                {u.isActive ? "غیرفعال‌سازی" : "فعال‌سازی"}
                              </button>
                              <button
                                type="button"
                                className="kprc-adm-act-btn is-danger"
                                onClick={() => removeUser(u)}
                              >
                                حذف
                              </button>
                            </>
                          ) : (
                            <span className="kprc-adm-sub">—</span>
                          )}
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
    </div>
  );
}
