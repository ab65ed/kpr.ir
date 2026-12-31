"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import {
  canDeleteMedia,
  canUploadMedia,
  type RolePermissions,
} from "@/lib/cms/permissions";
import { fmtSize, type UploadItem } from "./types";
import { PaginationBar } from "./PaginationBar";

export function MediaPanel({
  permissions,
  uploads,
  total,
  offset,
  limit,
  onPageChange,
  uploadingMedia,
  confirmId,
  copiedKey,
  onUpload,
  onCopy,
  onRemove,
}: {
  permissions: RolePermissions;
  uploads: UploadItem[];
  total: number;
  offset: number;
  limit: number;
  onPageChange: (nextOffset: number) => void;
  uploadingMedia: boolean;
  confirmId: string | null;
  copiedKey: string | null;
  onUpload: (file: File | null) => void;
  onCopy: (url: string, key: string, msg: string) => void;
  onRemove: (id: string) => void;
}) {
  const [dragOver, setDragOver] = useState(false);
  const allowUpload = canUploadMedia(permissions);
  const allowDelete = canDeleteMedia(permissions);

  return (
    <div className="kprc-adm-card">
      <div className="kprc-adm-card-head">
        <div>
          <h2>فایل‌ها و تصاویر بارگذاری‌شده</h2>
          <p className="kprc-adm-sub">حداکثر حجم مجاز ۱۰ مگابایت — تصویر، PDF و Word</p>
        </div>
        {allowUpload ? (
          <label className="kprc-adm-btn-primary cursor-pointer">
            <Icon name="upload" className="w-4 h-4" />
            <span>{uploadingMedia ? "در حال آپلود" : "آپلود فایل"}</span>
            <input
              type="file"
              hidden
              accept=".jpg,.jpeg,.png,.webp,.gif,.svg,.pdf,.doc,.docx"
              onChange={(e) => onUpload(e.target.files?.[0] ?? null)}
            />
          </label>
        ) : null}
      </div>

      {allowUpload ? (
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
            onUpload(e.dataTransfer.files?.[0] ?? null);
          }}
        >
          <Icon name="upload" className="w-5 h-5" />
          <span>فایل را اینجا رها کنید یا برای انتخاب کلیک نمایید</span>
          <input
            type="file"
            hidden
            accept=".jpg,.jpeg,.png,.webp,.gif,.svg,.pdf,.doc,.docx"
            onChange={(e) => onUpload(e.target.files?.[0] ?? null)}
          />
        </label>
      ) : null}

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
                      onClick={() => onCopy(u.url, `up:${u.id}`, "آدرس فایل کپی شد")}
                    >
                      <Icon
                        name={copiedKey === `up:${u.id}` ? "check" : "copy"}
                        className="w-3.5 h-3.5"
                      />
                      <span>{copiedKey === `up:${u.id}` ? "کپی شد" : "کپی لینک"}</span>
                    </button>
                    {allowDelete ? (
                      <button
                        type="button"
                        className={`kprc-adm-act-btn is-danger${armed ? " is-armed" : ""}`}
                        aria-label="حذف فایل"
                        onClick={() => onRemove(u.id)}
                      >
                        {armed ? "تأیید" : <Icon name="trash" className="w-3.5 h-3.5" />}
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <PaginationBar
        total={total}
        offset={offset}
        limit={limit}
        onChangeOffset={onPageChange}
        unitLabel="فایل"
      />
    </div>
  );
}
