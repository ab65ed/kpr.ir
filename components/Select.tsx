"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

export type SelectOption = { key: string; title: string };

/**
 * The custom dropdown used by the survey and invite forms with luminous white
 * surface styling, emerald hover states, and keyboard-safe click outside handling.
 */
export function Select({
  value,
  onChange,
  options,
  placeholder,
  multi = false,
  error = false,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  options: SelectOption[];
  placeholder: string;
  multi?: boolean;
  error?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const selected = options.filter((option) => value.includes(option.key));
  const label = selected.length
    ? selected.map((option) => option.title).join("، ")
    : placeholder;

  const toggle = (key: string) => {
    if (multi) {
      onChange(
        value.includes(key)
          ? value.filter((v) => v !== key)
          : [...value, key],
      );
    } else {
      onChange([key]);
      setOpen(false);
    }
  };

  return (
    <div className="cursor-pointer relative" ref={rootRef}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={error || undefined}
        className={`kprc-input h-12 w-full flex flex-row gap-2 items-center px-4 cursor-pointer relative kprc-text-start ${
          error ? "kprc-input--error" : ""
        }`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span
          className={`flex-grow text-sm select-none ${
            selected.length ? "text-black-500 font-medium" : "kprc-text-muted"
          }`}
        >
          {label}
        </span>
        <span
          className={`nuxt-icon !svg:h-full !svg:w-full !svg:mb-0 flex transition-transform duration-300 text-xl text-primary-400 ${
            open ? "rotate-180" : ""
          }`}
        >
          <Icon name="chevronDown" />
        </span>
      </button>
      {open ? (
        <div
          role="listbox"
          aria-multiselectable={multi || undefined}
          className="kprc-dropdown kprc-dropdown-panel absolute top-12 left-0 right-0 z-20 overflow-auto p-2 flex flex-col gap-1"
        >
          {options.map((option) => {
            const checked = value.includes(option.key);
            return (
              <button
                key={option.key}
                type="button"
                role="option"
                aria-selected={checked}
                className={`kprc-dropdown-link cursor-pointer border-0 bg-transparent w-full kprc-text-start ${
                  checked ? "kprc-dropdown-link--active" : ""
                }`}
                onClick={() => toggle(option.key)}
              >
                {multi ? (
                  <span
                    className={`flex items-center justify-center w-5 h-5 rounded-sm border-1 border-solid shrink-0 ${
                      checked
                        ? "bg-primary-500 border-primary-500"
                        : "border-gray-400 bg-white"
                    }`}
                  >
                    {checked ? (
                      <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none">
                        <path
                          d="M2.5 6.5L5 9L9.5 3.5"
                          stroke="white"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : null}
                  </span>
                ) : null}
                <span className="flex-grow">{option.title}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
