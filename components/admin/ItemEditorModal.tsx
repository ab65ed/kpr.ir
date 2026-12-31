"use client";

import { Icon } from "@/components/Icon";
import type { CollectionMeta, FieldDef } from "@/lib/cms/collections";
import { isWideField, resolveImg } from "./types";

export function ItemEditorModal({
  mode,
  meta,
  formState,
  setFormState,
  saving,
  canUpload = true,
  uploadingField,
  onUploadField,
  onSubmit,
  onClose,
}: {
  mode: "create" | "edit";
  meta: CollectionMeta;
  formState: Record<string, unknown>;
  setFormState: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
  saving: boolean;
  canUpload?: boolean;
  uploadingField: string | null;
  onUploadField: (fieldKey: string, file: File | null) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}) {
  const title = mode === "create" ? `افزودن به ${meta.label}` : `ویرایش ${meta.label}`;

  return (
    <div
      className="kprc-adm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <form className="kprc-adm-modal" onClick={(e) => e.stopPropagation()} onSubmit={onSubmit}>
        <div className="kprc-adm-modal-head">
          <h2>{title}</h2>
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
          <div className="kprc-adm-form-grid">
            {meta.fields.map((f: FieldDef) => (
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
                      {canUpload ? (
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
                            onChange={(e) => onUploadField(f.key, e.target.files?.[0] ?? null)}
                          />
                        </label>
                      ) : null}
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
          <button type="button" className="kprc-adm-act-btn" onClick={onClose}>
            انصراف
          </button>
          <button type="submit" className="kprc-adm-btn-primary" disabled={saving}>
            {saving ? "در حال ذخیره" : "ذخیره تغییرات"}
          </button>
        </div>
      </form>
    </div>
  );
}
