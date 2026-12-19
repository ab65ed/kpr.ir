"use client";

import { useRef, useState } from "react";
import { FormField } from "./FormField";
import { TextInput } from "./TextInput";
import { UploadBox } from "./UploadBox";
import { SubmitButton } from "./SubmitButton";
import { useToast } from "./Toast";

/**
 * Resume submission form for /jobs/[id]/send-cv.
 * POSTs directly to /api/submissions (matching ContactForm/SurveyForm/AuctionBidForm).
 */
export function SendCvForm({ jobId }: { jobId: string }) {
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { show, node } = useToast();

  const valid = Boolean(fullName && phoneNumber && email && birthDay && file);

  const submit = async () => {
    if (!valid) {
      show("لطفا تمام فیلدهای الزامی و فایل رزومه را تکمیل نمایید.", "error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      show("فرمت ایمیل واردشده معتبر نیست.", "error");
      return;
    }
    if (sending) return;
    setSending(true);

    const body = new FormData();
    body.append("formType", "resume");
    body.append("jobId", jobId);
    body.append("fullName", fullName.trim());
    body.append("phoneNumber", phoneNumber.trim());
    body.append("email", email.trim());
    body.append("birthDay", birthDay);
    if (file) body.append("file", file);

    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        body,
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; trackingCode?: string; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || String(res.status));
      setFullName("");
      setPhoneNumber("");
      setEmail("");
      setBirthDay("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      show(
        data.trackingCode
          ? `رزومه شما ثبت شد (کد رهگیری: ${data.trackingCode})`
          : "اطلاعات با موفقیت ثبت شد",
        "success",
      );
    } catch {
      show("لطفا موارد را به درستی تکمیل نمایید.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="kprc-port-shell">
      <div className="kprc-cnt-form-card">
        <div className="kprc-cnt-form-head">
          <div className="kprc-cert-meta">
            <span className="kprc-cert-index">SEND RESUME</span>
            <span className="kprc-cert-rule" aria-hidden="true" />
          </div>
          <h2 className="kprc-ph-title">فرم ارسال رزومه و اطلاعات فردی</h2>
          <p className="text-sm kprc-text-muted m-0">
            لطفا اطلاعات تماس و فایل رزومه خود را بارگذاری نمایید.
          </p>
        </div>

        <div className="grid grid-cols-2 <md:grid-cols-1 gap-6 items-start">
          <div className="flex flex-col gap-4">
            <FormField title="نام و نام خانوادگی" required>
              <TextInput
                name="fullName"
                placeholder="نام و نام خانوادگی"
                value={fullName}
                onChange={setFullName}
              />
            </FormField>

            <div className="grid grid-cols-2 <md:grid-cols-1 gap-3">
              <FormField title="شماره همراه" required>
                <TextInput
                  name="phoneNumber"
                  placeholder="09xxxxxxxxx"
                  dir="ltr"
                  type="tel"
                  inputMode="tel"
                  value={phoneNumber}
                  onChange={setPhoneNumber}
                />
              </FormField>
              <FormField title="ایمیل" required>
                <TextInput
                  name="email"
                  placeholder="name@example.com"
                  dir="ltr"
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={setEmail}
                />
              </FormField>
            </div>

            <FormField title="تاریخ تولد" required>
              <input
                type="date"
                name="birthDay"
                value={birthDay}
                onChange={(e) => setBirthDay(e.target.value)}
                className="kprc-input p-3 text-sm text-black-500 outline-none w-full min-h-11"
              />
            </FormField>
          </div>

          <div className="flex flex-col gap-4">
            <FormField title="فایل رزومه" required>
              <UploadBox
                label="لطفا فایل رزومه خود را آپلود کنید"
                fileName={file?.name ?? ""}
                inputRef={fileRef}
                onChange={setFile}
              />
            </FormField>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <SubmitButton
            label={sending ? "در حال ارسال..." : "ارسال رزومه"}
            disabled={!valid || sending}
            onClick={submit}
          />
        </div>
      </div>
      {node}
    </div>
  );
}
