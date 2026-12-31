"use client";

import { useRef, useState } from "react";
import { FormField } from "./FormField";
import { TextInput } from "./TextInput";
import { UploadBox } from "./UploadBox";
import { SubmitButton } from "./SubmitButton";
import { useToast } from "./Toast";

/**
 * The bid-info form on the auction detail page. POSTs to the same
 * /AuctionBid endpoint the live site calls, with the same field names.
 */
export function AuctionBidForm({
  auctionId,
  auctionNumber,
  auctionSubject,
}: {
  auctionId?: string;
  auctionNumber?: string;
  auctionSubject?: string;
} = {}) {
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [nationalID, setNationalID] = useState("");
  const [economicCode, setEconomicCode] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { show, node } = useToast();

  const valid = Boolean(
    fullName &&
      companyName &&
      phoneNumber &&
      email &&
      nationalID &&
      economicCode &&
      file,
  );

  const submit = async () => {
    if (!valid) {
      show("لطفا موارد را به درستی تکمیل نمایید.", "error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      show("فرمت ایمیل واردشده معتبر نیست.", "error");
      return;
    }
    if (sending) return;
    setSending(true);
    const body = new FormData();
    body.append("formType", "auction_bid");
    if (auctionId) body.append("auctionId", auctionId);
    if (auctionNumber) body.append("auctionNumber", auctionNumber);
    if (auctionSubject) body.append("auctionSubject", auctionSubject);
    body.append("fullName", fullName.trim());
    body.append("companyName", companyName.trim());
    body.append("phoneNumber", phoneNumber.trim());
    body.append("email", email.trim());
    body.append("nationalID", nationalID.trim());
    body.append("economicCode", economicCode.trim());
    if (file) body.append("file", file);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        body,
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; trackingCode?: string; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || String(res.status));
      setFullName("");
      setCompanyName("");
      setPhoneNumber("");
      setEmail("");
      setNationalID("");
      setEconomicCode("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      show(
        data.trackingCode
          ? `درخواست ثبت شد (کد رهگیری: ${data.trackingCode})`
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
    <div className="kprc-cnt-form-card">
      <div className="kprc-cnt-form-head">
        <div className="kprc-cert-meta">
          <span className="kprc-cert-index">BID SUBMISSION</span>
          <span className="kprc-cert-rule" aria-hidden="true" />
        </div>
        <h3 className="kprc-ph-title">ثبت مشخصات و بارگذاری فیش واریزی</h3>
        <p className="text-sm kprc-text-muted m-0">
          مشخصات نماینده، اطلاعات حقوقی شرکت و تصویر فیش واریزی را جهت دریافت اسناد تکمیل فرمایید.
        </p>
      </div>

      <div className="grid grid-cols-2 <md:grid-cols-1 gap-4">
        <FormField title="نام و نام خانوادگی" required>
          <TextInput
            name="fullName"
            placeholder="نام و نام خانوادگی نماینده"
            value={fullName}
            onChange={setFullName}
          />
        </FormField>
        <FormField title="نام شرکت" required>
          <TextInput
            name="companyName"
            placeholder="نام رسمی شرکت"
            value={companyName}
            onChange={setCompanyName}
          />
        </FormField>
        <FormField title="شماره تلفن" required>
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
            placeholder="info@company.ir"
            dir="ltr"
            type="email"
            inputMode="email"
            value={email}
            onChange={setEmail}
          />
        </FormField>
        <FormField title="شناسه ملی" required>
          <TextInput
            name="nationalID"
            placeholder="14000000000"
            dir="ltr"
            inputMode="numeric"
            value={nationalID}
            onChange={setNationalID}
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

      <FormField title="بارگذاری فیش واریزی" required>
        <UploadBox
          label="بارگذاری تصویر یا PDF فیش واریزی"
          fileName={file?.name ?? ""}
          inputRef={fileRef}
          onChange={setFile}
        />
      </FormField>

      <div className="flex justify-end pt-2">
        <SubmitButton
          label={sending ? "در حال ثبت..." : "ثبت درخواست"}
          disabled={!valid || sending}
          onClick={submit}
        />
      </div>
      {node}
    </div>
  );
}
