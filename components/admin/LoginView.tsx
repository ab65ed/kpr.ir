"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { AdminUser } from "./types";

export function LoginView({
  onSuccess,
  onNotify,
  toastNode,
}: {
  onSuccess: (user: AdminUser) => void;
  onNotify: (msg: string, kind: "success" | "error") => void;
  toastNode: React.ReactNode;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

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
        onNotify(msg, "error");
        return;
      }
      setPassword("");
      setLoginError("");
      onSuccess(json.user);
      onNotify("ورود انجام شد", "success");
    } finally {
      setLoggingIn(false);
    }
  };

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
              placeholder="نام کاربری"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>
          <label className="kprc-adm-field">
            <span>رمز عبور</span>
            <div className="kprc-adm-input-wrap">
              <input
                type={showPass ? "text" : "password"}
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
                aria-label={showPass ? "مخفی کردن رمز" : "نمایش رمز"}
                onClick={() => setShowPass((v) => !v)}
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
