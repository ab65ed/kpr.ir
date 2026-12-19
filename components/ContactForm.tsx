"use client";

import { useState } from "react";
import { TextInput } from "./TextInput";
import { SubmitButton } from "./SubmitButton";
import { useToast } from "./Toast";

/**
 * The "با ما درارتباط باشید" message form (POST /ContactUsForm). All four
 * fields are optional in the schema but the button only enables once every
 * one of them has a value, exactly like the original.
 */
export function ContactForm() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [description, setDescription] = useState("");
  const [sending, setSending] = useState(false);
  const { show, node } = useToast();

  const valid = Boolean(firstName && lastName && phoneNumber && description);

  const submit = async () => {
    if (!valid) {
      show("لطفا موارد را به درستی تکمیل نمایید.", "error");
      return;
    }
    if (sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formType: "contact",
          firstName,
          lastName,
          phoneNumber,
          description,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; trackingCode?: string; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || String(res.status));
      setFirstName("");
      setLastName("");
      setPhoneNumber("");
      setDescription("");
      show(
        data.trackingCode
          ? `پیام شما ثبت شد (کد رهگیری: ${data.trackingCode})`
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
    <>
      {/* The contact form schema has no field titles, only placeholders. */}
      <div className="flex flex-col gap-3 items-stretch !flex-row children:grow-1">
        <div className="flex flex-col gap-1 items-stretch text-base">
          <TextInput
            name="firstName"
            placeholder={"نام"}
            value={firstName}
            onChange={setFirstName}
          />
        </div>
        <div className="flex flex-col gap-1 items-stretch text-base">
          <TextInput
            name="lastName"
            placeholder={"نام خانوادگی"}
            value={lastName}
            onChange={setLastName}
          />
        </div>
      </div>
      <div className="flex flex-col gap-3 items-stretch">
        <div className="flex flex-col gap-1 items-stretch text-base">
          <TextInput
            name="phoneNumber"
            placeholder={"شماره همراه"}
            value={phoneNumber}
            onChange={setPhoneNumber}
          />
        </div>
        <div className="flex flex-col gap-1 items-stretch text-base">
          <TextInput
            name="description"
            placeholder={"اینجا بنویسید"}
            value={description}
            onChange={setDescription}
          />
        </div>
      </div>
      <SubmitButton
        label={"ارسال پیام"}
        disabled={!valid || sending}
        onClick={submit}
      />
      {node}
    </>
  );
}
