"use client";

import type { HTMLAttributes } from "react";

/** The luminous bordered text input used by every form on the site. */
export function TextInput({
  name,
  placeholder,
  value,
  onChange,
  dir,
  inputMode = "text",
  type = "text",
}: {
  name: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  dir?: "ltr" | "rtl";
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  type?: "text" | "email" | "tel";
}) {
  return (
    <div className="kprc-input h-12 flex gap-2 items-stretch px-4">
      <input
        className={`flex-grow bg-transparent outline-none text-sm text-black-500${
          dir === "ltr" ? " kprc-input-ltr" : ""
        }`}
        dir={dir}
        inputMode={inputMode}
        name={name}
        placeholder={placeholder}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
