"use client";

import { Icon } from "@/components/Icon";
import { FORM_TYPE_LABELS } from "@/lib/cms/collections";
import {
  allowedSubmissionTypesFor,
  canManageSubmissionType,
  type RolePermissions,
} from "@/lib/cms/permissions";
import { formatJalali } from "@/lib/jalali";
import {
  ATTACHMENT_FIELD_LABELS,
  PAYLOAD_KEY_LABELS,
  STATUS_LABELS,
  faNum,
  statusTone,
  type SubmissionItem,
} from "./types";
import { PaginationBar } from "./PaginationBar";

function extractAttachmentLinks(sub: SubmissionItem): { label: string; url: string }[] {
  const seen = new Set<string>();
  const links: { label: string; url: string }[] = [];

  const attachMap = sub.payload?.attachments;
  if (attachMap && typeof attachMap === "object") {
    for (const [key, val] of Object.entries(attachMap as Record<string, unknown>)) {
      if (typeof val === "string" && val && !seen.has(val)) {
        seen.add(val);
        links.push({
          label: ATTACHMENT_FIELD_LABELS[key] ?? `فایل پیوست (${key})`,
          url: val,
        });
      }
    }
  }
  if (sub.attachmentPath && !seen.has(sub.attachmentPath)) {
    links.push({ label: "دانلود فایل پیوست", url: sub.attachmentPath });
  }
  return links;
}

export function SubmissionsPanel({
  permissions,
  submissions,
  total,
  offset,
  limit,
  onPageChange,
  subFilter,
  setSubFilter,
  confirmId,
  onInspect,
  onChangeStatus,
  onRemove,
}: {
  permissions: RolePermissions;
  submissions: SubmissionItem[];
  total: number;
  offset: number;
  limit: number;
  onPageChange: (nextOffset: number) => void;
  subFilter: string;
  setSubFilter: (val: string) => void;
  confirmId: string | null;
  onInspect: (item: SubmissionItem) => void;
  onChangeStatus: (id: string, status: string) => void;
  onRemove: (id: string) => void;
}) {
  const allowedTypes = allowedSubmissionTypesFor(permissions);

  return (
    <div className="kprc-adm-card">
      <div className="kprc-adm-card-head">
        <div className="kprc-adm-chips" role="tablist" aria-label="فیلتر نوع فرم">
          {allowedTypes.length > 1 ? (
            <button
              type="button"
              role="tab"
              aria-selected={subFilter === ""}
              className={`kprc-adm-chip${subFilter === "" ? " is-active" : ""}`}
              onClick={() => setSubFilter("")}
            >
              همه فرم‌ها
            </button>
          ) : null}
          {allowedTypes.map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={subFilter === k || (allowedTypes.length === 1 && subFilter === "")}
              className={`kprc-adm-chip${
                subFilter === k || (allowedTypes.length === 1 && subFilter === "") ? " is-active" : ""
              }`}
              onClick={() => setSubFilter(allowedTypes.length === 1 ? "" : k)}
            >
              {FORM_TYPE_LABELS[k] ?? k}
            </button>
          ))}
        </div>
        <span className="kprc-adm-count-meta">{faNum(total)} رکورد</span>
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
                const canEditRow = canManageSubmissionType(permissions, s.formType);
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
                      {canEditRow ? (
                        <select
                          className={`kprc-adm-mini-select is-${statusTone(s.status)}`}
                          aria-label={`وضعیت ${s.trackingCode}`}
                          value={s.status}
                          onChange={(e) => onChangeStatus(s.id, e.target.value)}
                        >
                          <option value="NEW">جدید</option>
                          <option value="REVIEWED">بررسی‌شده</option>
                          <option value="ARCHIVED">بایگانی</option>
                        </select>
                      ) : (
                        <span className={`kprc-adm-status is-${statusTone(s.status)}`}>
                          <span className="kprc-adm-dot" aria-hidden="true" />
                          {STATUS_LABELS[s.status] ?? s.status}
                        </span>
                      )}
                    </td>
                    <td className="kprc-adm-muted kprc-adm-num">{formatJalali(s.createdAt)}</td>
                    <td className="is-end">
                      <div className="kprc-adm-row-acts">
                        <button
                          type="button"
                          className="kprc-adm-act-btn"
                          onClick={() => onInspect(s)}
                        >
                          جزئیات
                        </button>
                        {canEditRow ? (
                          <button
                            type="button"
                            className={`kprc-adm-act-btn is-danger${armed ? " is-armed" : ""}`}
                            onClick={() => onRemove(s.id)}
                          >
                            {armed ? "تأیید حذف" : "حذف"}
                          </button>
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
      <PaginationBar
        total={total}
        offset={offset}
        limit={limit}
        onChangeOffset={onPageChange}
        unitLabel="رکورد"
      />
    </div>
  );
}

export function SubmissionDetailModal({
  submission,
  permissions,
  confirmId,
  onClose,
  onChangeStatus,
  onRemove,
}: {
  submission: SubmissionItem;
  permissions: RolePermissions;
  confirmId: string | null;
  onClose: () => void;
  onChangeStatus: (id: string, status: string) => void;
  onRemove: (id: string) => void;
}) {
  const canEdit = canManageSubmissionType(permissions, submission.formType);
  const attachments = extractAttachmentLinks(submission);
  const visiblePayloadEntries = Object.entries(submission.payload).filter(
    ([k]) => k !== "attachments",
  );

  return (
    <div
      className="kprc-adm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`جزئیات ${submission.trackingCode}`}
      onClick={onClose}
    >
      <div className="kprc-adm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="kprc-adm-modal-head">
          <div>
            <h2>{FORM_TYPE_LABELS[submission.formType] ?? submission.formType}</h2>
            <bdi dir="ltr" className="kprc-adm-modal-code">
              {submission.trackingCode}
            </bdi>
          </div>
          <button
            type="button"
            aria-label="بستن"
            className="kprc-adm-modal-close"
            onClick={onClose}
          >
            <Icon name="x" className="w-5 h-5" />
          </button>
        </div>
        <div className="kprc-adm-modal-body">
          <div className="kprc-adm-kv-grid">
            <div className="kprc-adm-kv">
              <span>نام / شرکت</span>
              <strong>
                <bdi>{submission.fullName || "—"}</bdi>
              </strong>
            </div>
            <div className="kprc-adm-kv">
              <span>تلفن</span>
              <strong>
                <bdi dir="ltr" className="kprc-adm-mono">
                  {submission.phone || "—"}
                </bdi>
              </strong>
            </div>
            <div className="kprc-adm-kv">
              <span>ایمیل</span>
              <strong>
                <bdi dir="ltr" className="kprc-adm-mono">
                  {submission.email || "—"}
                </bdi>
              </strong>
            </div>
            <div className="kprc-adm-kv">
              <span>تاریخ ثبت</span>
              <strong className="kprc-adm-num">{formatJalali(submission.createdAt)}</strong>
            </div>
          </div>

          {attachments.length > 0 ? (
            <div className="kprc-adm-row-acts" style={{ flexWrap: "wrap" }}>
              {attachments.map((att) => (
                <a
                  key={att.url}
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kprc-adm-act-btn kprc-adm-attach"
                >
                  <Icon name="download" className="w-4 h-4" />
                  <span>{att.label}</span>
                </a>
              ))}
            </div>
          ) : null}

          <div className="kprc-adm-kv-list">
            {visiblePayloadEntries.map(([k, v]) => (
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
              {JSON.stringify(submission.payload, null, 2)}
            </pre>
          </details>
        </div>
        <div className="kprc-adm-modal-foot is-split">
          {canEdit ? (
            <select
              className={`kprc-adm-mini-select is-${statusTone(submission.status)}`}
              value={submission.status}
              onChange={(e) => onChangeStatus(submission.id, e.target.value)}
            >
              <option value="NEW">جدید</option>
              <option value="REVIEWED">بررسی‌شده</option>
              <option value="ARCHIVED">بایگانی</option>
            </select>
          ) : (
            <span className={`kprc-adm-status is-${statusTone(submission.status)}`}>
              <span className="kprc-adm-dot" aria-hidden="true" />
              {STATUS_LABELS[submission.status] ?? submission.status}
            </span>
          )}
          <div className="kprc-adm-row-acts">
            {canEdit ? (
              <button
                type="button"
                className={`kprc-adm-act-btn is-danger${
                  confirmId === `sub:${submission.id}` ? " is-armed" : ""
                }`}
                onClick={() => onRemove(submission.id)}
              >
                {confirmId === `sub:${submission.id}` ? "تأیید حذف" : "حذف"}
              </button>
            ) : null}
            <button type="button" className="kprc-adm-act-btn" onClick={onClose}>
              بستن
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
