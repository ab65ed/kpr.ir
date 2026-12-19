"use client";

import { useRef, useState } from "react";
import { FormField } from "./FormField";
import { TextInput } from "./TextInput";
import { Select } from "./Select";
import { UploadBox } from "./UploadBox";
import { SubmitButton } from "./SubmitButton";
import { useToast } from "./Toast";

const CONTEXT_OPTIONS = [
  { key: "تامین کننده", title: "تامین کننده" },
  { key: "نمایندگی", title: "نمایندگی" },
  { key: "Trader", title: "Trader" },
  { key: "تولید کننده", title: "تولید کننده" },
];

/**
 * Supplier / vendor invitation form for /invite-companies.
 * Organized into 3 calm Swiss B2B dossier chapters; POSTs to /api/submissions.
 */
export function InviteCompaniesForm() {
  const [name, setName] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [economicCode, setEconomicCode] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [context, setContext] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [newspaper, setNewspaper] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const attachmentRef = useRef<HTMLInputElement>(null);
  const newspaperRef = useRef<HTMLInputElement>(null);
  const { show, node } = useToast();

  const valid = Boolean(
    nationalId &&
      economicCode &&
      email &&
      newspaper &&
      context.length &&
      description,
  );

  const submit = async () => {
    if (!valid) {
      show("لطفا تمام فیلدهای الزامی و فایل روزنامه رسمی را تکمیل نمایید.", "error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      show("فرمت ایمیل واردشده معتبر نیست.", "error");
      return;
    }
    if (sending) return;
    setSending(true);

    const body = new FormData();
    body.append("formType", "invite_company");
    if (name.trim()) body.append("name", name.trim());
    body.append("nationalId", nationalId.trim());
    body.append("economicCode", economicCode.trim());
    if (address.trim()) body.append("address", address.trim());
    body.append("email", email.trim());
    body.append("context", context[0]);
    body.append("description", description.trim());
    if (attachment) body.append("attachment", attachment);
    if (newspaper) body.append("newspaper", newspaper);

    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        body,
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; trackingCode?: string; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || String(res.status));
      setName("");
      setNationalId("");
      setEconomicCode("");
      setAddress("");
      setEmail("");
      setContext([]);
      setDescription("");
      setAttachment(null);
      setNewspaper(null);
      if (attachmentRef.current) attachmentRef.current.value = "";
      if (newspaperRef.current) newspaperRef.current.value = "";
      show(
        data.trackingCode
          ? `اطلاعات ثبت شد (کد رهگیری: ${data.trackingCode})`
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
    <div className="kprc-port-shell kprc-rv">
      <div className="kprc-cnt-form-card">
        <div className="kprc-cnt-form-head">
          <div className="kprc-cert-meta">
            <span className="kprc-cert-index">VENDOR DOSSIER</span>
            <span className="kprc-cert-rule" aria-hidden="true" />
          </div>
          <h2 className="kprc-ph-title">ثبت مشخصات شرکت‌ها و تأمین‌کنندگان</h2>
          <p className="text-sm kprc-text-muted m-0">
            جهت ارزیابی و عضویت در فهرست تأمین‌کنندگان و پیمانکاران پتروپالایش کنگان، مشخصات حقوقی و تصویر روزنامه رسمی را ثبت نمایید.
          </p>
        </div>

        <section className="kprc-dossier-chapter" aria-label="هویت حقوقی شرکت">
          <div className="kprc-dossier-chapter-head">
            <span className="kprc-dossier-num">۰۱</span>
            <h3 className="kprc-dossier-title">هویت حقوقی شرکت</h3>
          </div>
          <div className="grid grid-cols-3 <md:grid-cols-1 gap-4">
            <FormField title="نام شرکت">
              <TextInput
                name="name"
                placeholder="نام رسمی شرکت"
                value={name}
                onChange={setName}
              />
            </FormField>
            <FormField title="شناسه ملی" required>
              <TextInput
                name="nationalId"
                placeholder="14000000000"
                dir="ltr"
                inputMode="numeric"
                value={nationalId}
                onChange={setNationalId}
              />
            </FormField>
            <FormField title="کد اقتصادی" required>
              <TextInput
                name="economicCode"
                placeholder="411000000000"
                dir="ltr"
                inputMode="numeric"
                value={economicCode}
                onChange={setEconomicCode}
              />
            </FormField>
          </div>
        </section>

        <section className="kprc-dossier-chapter" aria-label="زمینه و شرح فعالیت">
          <div className="kprc-dossier-chapter-head">
            <span className="kprc-dossier-num">۰۲</span>
            <h3 className="kprc-dossier-title">زمینه و شرح فعالیت</h3>
          </div>
          <div className="grid grid-cols-2 <md:grid-cols-1 gap-4">
            <FormField title="آدرس">
              <TextInput
                name="address"
                placeholder="نشانی دفتر مرکزی یا کارخانه"
                value={address}
                onChange={setAddress}
              />
            </FormField>
            <FormField title="ایمیل" required>
              <TextInput
                name="email"
                placeholder="info@company.ir"
                dir="ltr"
                type="email"
                inputMode="email"
                value={email}
                onChange={setEmail}
              />
            </FormField>
            <FormField title="زمینه فعالیت" required>
              <Select
                value={context}
                onChange={setContext}
                options={CONTEXT_OPTIONS}
                placeholder="انتخاب زمینه فعالیت"
              />
            </FormField>
            <FormField title="شرح فعالیت" required>
              <TextInput
                name="description"
                placeholder="خلاصه حوزه محصولات یا خدمات"
                value={description}
                onChange={setDescription}
              />
            </FormField>
          </div>
        </section>

        <section className="kprc-dossier-chapter" aria-label="مدارک و روزنامه رسمی">
          <div className="kprc-dossier-chapter-head">
            <span className="kprc-dossier-num">۰۳</span>
            <h3 className="kprc-dossier-title">مدارک و روزنامه رسمی</h3>
          </div>
          <div className="grid grid-cols-2 <md:grid-cols-1 gap-5">
            <FormField title="پیوست (رزومه - مدارک)">
              <UploadBox
                label="بارگذاری رزومه یا مدارک تکمیلی (اختیاری)"
                fileName={attachment?.name ?? ""}
                inputRef={attachmentRef}
                onChange={setAttachment}
              />
            </FormField>
            <FormField title="روزنامه رسمی" required>
              <UploadBox
                label="بارگذاری تصویر یا PDF روزنامه رسمی"
                fileName={newspaper?.name ?? ""}
                inputRef={newspaperRef}
                onChange={setNewspaper}
              />
            </FormField>
          </div>
        </section>

        <div className="flex justify-end pt-3">
          <SubmitButton
            label={sending ? "در حال ارسال..." : "ارسال اطلاعات"}
            disabled={!valid || sending}
            onClick={submit}
          />
        </div>
      </div>
      {node}
    </div>
  );
}
