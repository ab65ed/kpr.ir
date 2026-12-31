"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { faNum } from "./types";

export function SecurityPanel({
  onNotify,
}: {
  onNotify: (msg: string, kind: "success" | "error") => void;
}) {
  const [curPass, setCurPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showSecPass, setShowSecPass] = useState(false);
  const [changingPass, setChangingPass] = useState(false);

  const doChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmPass && newPass !== confirmPass) {
      onNotify("تکرار رمز عبور جدید یکسان نیست", "error");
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
        onNotify(json.error || "خطا در تغییر رمز", "error");
        return;
      }
      setCurPass("");
      setNewPass("");
      setConfirmPass("");
      onNotify("رمز عبور تغییر کرد", "success");
    } finally {
      setChangingPass(false);
    }
  };

  return (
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
          <span className={`kprc-adm-hint${newPass.length >= 8 ? " is-ok" : ""}`}>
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
            <span className={`kprc-adm-hint${confirmPass === newPass ? " is-ok" : " is-warn"}`}>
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
  );
}
