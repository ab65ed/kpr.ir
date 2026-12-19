"use client";

import { useState } from "react";
import { FormField } from "./FormField";
import { TextInput } from "./TextInput";
import { Select } from "./Select";
import { SubmitButton } from "./SubmitButton";
import { useToast } from "./Toast";

const RATING_OPTIONS = [
  { key: "great", title: "عالی" },
  { key: "very good", title: "خیلی خوب" },
  { key: "good", title: "خوب" },
  { key: "medium", title: "متوسط" },
  { key: "weak", title: "ضعیف" },
] as const;

type RatingKey = (typeof RATING_OPTIONS)[number]["key"] | "";

function LikertRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: RatingKey;
  onChange: (val: RatingKey) => void;
}) {
  return (
    <div className="kprc-srv-likert-row">
      <span className="kprc-srv-likert-label">
        {label}
        <span className="text-primary-200 ms-1" aria-hidden="true">
          *
        </span>
      </span>
      <div className="kprc-srv-likert-group" role="radiogroup" aria-label={label}>
        {RATING_OPTIONS.map((opt) => {
          const active = value === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(opt.key)}
              className={`kprc-srv-pill${active ? " kprc-srv-pill--active" : ""}`}
            >
              {opt.title}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The 12-question customer survey. Same schema, endpoint (/Survey) and
 * success message as the live site, organized into 3 calm chapters with
 * 1-click Swiss Likert rating rows and a quiet 3px RTL completion bar.
 */
export function SurveyForm() {
  const [portal, setPortal] = useState<string[]>([]);
  const [productType, setProductType] = useState<string[]>([]);
  const [time, setTime] = useState<RatingKey>("");
  const [productTime, setProductTime] = useState<RatingKey>("");
  const [productQuality, setProductQuality] = useState<RatingKey>("");
  const [financialTransactions, setFinancialTransactions] = useState<RatingKey>("");
  const [behavior, setBehavior] = useState<RatingKey>("");
  const [easeOfContact, setEaseOfContact] = useState<RatingKey>("");
  const [easeOfWebsite, setEaseOfWebsite] = useState<RatingKey>("");
  const [supplyQuality, setSupplyQuality] = useState<RatingKey>("");
  const [companyName, setCompanyName] = useState("");
  const [fullName, setFullName] = useState("");
  const [suggestions, setSuggestions] = useState("");
  const [sending, setSending] = useState(false);
  const { show, node } = useToast();

  const requiredChecks = [
    portal.length > 0,
    productType.length > 0,
    Boolean(time),
    Boolean(productTime),
    Boolean(productQuality),
    Boolean(financialTransactions),
    Boolean(behavior),
    Boolean(easeOfContact),
    Boolean(easeOfWebsite),
    Boolean(supplyQuality),
    Boolean(companyName.trim()),
  ];
  const answeredCount = requiredChecks.filter(Boolean).length;
  const totalRequired = requiredChecks.length;
  const progressPct = Math.round((answeredCount / totalRequired) * 100);
  const valid = answeredCount === totalRequired;

  const submit = async () => {
    if (!valid) {
      show("لطفا موارد الزامی نظرسنجی را تکمیل نمایید.", "error");
      return;
    }
    if (sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formType: "survey",
          informationPortal: portal,
          productType: productType[0],
          time,
          productTime,
          productQuality,
          financialTransactions,
          behavior,
          easeOfContact,
          easeOfWebsite,
          supplyQuality,
          companyName: companyName.trim(),
          fullName: fullName.trim(),
          suggestions: suggestions.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; trackingCode?: string; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || String(res.status));
      setPortal([]);
      setProductType([]);
      setTime("");
      setProductTime("");
      setProductQuality("");
      setFinancialTransactions("");
      setBehavior("");
      setEaseOfContact("");
      setEaseOfWebsite("");
      setSupplyQuality("");
      setCompanyName("");
      setFullName("");
      setSuggestions("");
      show(
        data.trackingCode
          ? `نظر شما ثبت شد (کد رهگیری: ${data.trackingCode})`
          : "نظر شما با موفقیت ثبت شد",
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
            <span className="kprc-cert-index">COMMERCIAL FEEDBACK</span>
            <span className="kprc-cert-rule" aria-hidden="true" />
          </div>
          <h2 className="kprc-ph-title">فرم ارزیابی کیفیت محصولات و خدمات بازرگانی</h2>
          <p className="text-sm kprc-text-muted leading-7 m-0">
            اداره بازرگانی و بازاریابی در نظر دارد با استفاده از نظرات شما سطح کیفیت محصولات و خدمات ارائه‌شده را ارتقا دهد. خواهشمند است ضمن تکمیل فرم زیر، دیدگاه و پیشنهاد خود را جهت بررسی ارسال فرمایید.
          </p>
        </div>

        <div className="kprc-srv-progress-wrap" aria-live="polite">
          <div className="kprc-srv-progress-meta">
            <span>پیشرفت تکمیل موارد الزامی</span>
            <span>
              {answeredCount.toLocaleString("fa-IR")} از{" "}
              {totalRequired.toLocaleString("fa-IR")}
            </span>
          </div>
          <div
            className="kprc-srv-progress-track"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="درصد تکمیل نظرسنجی"
          >
            <div
              className="kprc-srv-progress-fill"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <section className="kprc-dossier-chapter" aria-label="کانال اطلاع‌رسانی و نوع محصول">
          <div className="kprc-dossier-chapter-head">
            <span className="kprc-dossier-num">۰۱</span>
            <h3 className="kprc-dossier-title">کانال اطلاع‌رسانی و نوع محصول</h3>
          </div>
          <div className="grid grid-cols-2 <md:grid-cols-1 gap-4">
            <FormField
              title="از چه طریقی اطلاعات مورد نیاز خود را دریافت می‌کنید؟"
              required
            >
              <Select
                value={portal}
                onChange={setPortal}
                multi
                options={[
                  { key: "in person", title: "مراجعه حضوری" },
                  { key: "website", title: "پایگاه اینترنتی" },
                  { key: "voicemail", title: "تلفن گویا" },
                  { key: "phoneCall", title: "تماس تلفنی" },
                  { key: "other", title: "سایر" },
                ]}
                placeholder="انتخاب یک یا چند گزینه"
              />
            </FormField>
            <FormField title="خریدار کدام محصول هستید؟" required>
              <Select
                value={productType}
                onChange={setProductType}
                options={[
                  { key: "polymer", title: "پلیمری" },
                  { key: "petrochemical", title: "پالایشی و پتروشیمی" },
                  { key: "polymer&petrochemical", title: "هردو دسته" },
                ]}
                placeholder="انتخاب دسته محصول"
              />
            </FormField>
          </div>
        </section>

        <section className="kprc-dossier-chapter" aria-label="کیفیت، زمان تحویل و مبادلات مالی">
          <div className="kprc-dossier-chapter-head">
            <span className="kprc-dossier-num">۰۲</span>
            <h3 className="kprc-dossier-title">کیفیت محصول، زمان تحویل و مبادلات مالی</h3>
          </div>
          <div className="kprc-srv-likert-list">
            <LikertRow
              label="زمان تحویل محصول"
              value={time}
              onChange={setTime}
            />
            <LikertRow
              label="زمان تحویل محصول خریداری‌شده"
              value={productTime}
              onChange={setProductTime}
            />
            <LikertRow
              label="کیفیت محصول"
              value={productQuality}
              onChange={setProductQuality}
            />
            <LikertRow
              label="وضعیت تبادلات مالی"
              value={financialTransactions}
              onChange={setFinancialTransactions}
            />
          </div>
        </section>

        <section className="kprc-dossier-chapter" aria-label="تعامل کارشناسان و سهولت خدمات">
          <div className="kprc-dossier-chapter-head">
            <span className="kprc-dossier-num">۰۳</span>
            <h3 className="kprc-dossier-title">تعامل کارشناسان، سهولت ارتباط و رقابت‌پذیری</h3>
          </div>
          <div className="kprc-srv-likert-list">
            <LikertRow
              label="نحوه برخورد مسئولین و کارشناسان فروش"
              value={behavior}
              onChange={setBehavior}
            />
            <LikertRow
              label="سهولت ارتباط با مسئولین و کارشناسان"
              value={easeOfContact}
              onChange={setEaseOfContact}
            />
            <LikertRow
              label="سهولت دسترسی و استفاده از سایت جهت خرید اینترنتی"
              value={easeOfWebsite}
              onChange={setEaseOfWebsite}
            />
            <LikertRow
              label="مطلوبیت و کیفیت عرضه محصول در مقایسه با سایر رقبا"
              value={supplyQuality}
              onChange={setSupplyQuality}
            />
          </div>
        </section>

        <section className="kprc-dossier-chapter" aria-label="مشخصات و پیشنهادات">
          <div className="kprc-dossier-chapter-head">
            <span className="kprc-dossier-num">۰۴</span>
            <h3 className="kprc-dossier-title">مشخصات پاسخ‌دهنده و پیشنهادات</h3>
          </div>
          <div className="grid grid-cols-2 <md:grid-cols-1 gap-4">
            <FormField title="نام شرکت" required>
              <TextInput
                name="companyName"
                placeholder="نام شرکت یا سازمان"
                value={companyName}
                onChange={setCompanyName}
              />
            </FormField>
            <FormField title="نام و نام خانوادگی (اختیاری)">
              <TextInput
                name="fullName"
                placeholder="در صورت تمایل وارد نمایید"
                value={fullName}
                onChange={setFullName}
              />
            </FormField>
          </div>
          <FormField title="پیشنهادات و انتقادات">
            <textarea
              className="kprc-input p-3.5 text-sm text-black-500 outline-none w-full leading-7"
              name="suggestions"
              rows={4}
              placeholder="دیدگاه‌ها یا پیشنهادهای اصلاحی خود را بنویسید"
              value={suggestions}
              onChange={(event) => setSuggestions(event.target.value)}
            />
          </FormField>
        </section>

        <div className="flex justify-end pt-2">
          <SubmitButton
            label={sending ? "در حال ثبت..." : "ثبت نظر"}
            disabled={!valid || sending}
            onClick={submit}
          />
        </div>
      </div>
      {node}
    </div>
  );
}
