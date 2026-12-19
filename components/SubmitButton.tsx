"use client";

import { Icon } from "./Icon";

/**
 * The primary CTA button using the KPRC enterprise gradient when enabled
 * and a clean muted surface when disabled.
 */
export function SubmitButton({
  label,
  className,
  disabled,
  onClick,
}: {
  label: string;
  className?: string;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      className={`${disabled ? "kprc-btn-disabled" : "kprc-btn-primary"} ${className ?? ""}`}
      disabled={disabled}
      onClick={onClick}
    >
      <span
        className="nuxt-icon !svg:h-full !svg:w-full !svg:mb-0 flex svg:w-5 h-5"
        style={{ display: "none" }}
      >
        <Icon name="spinner" />
      </span>
      <span className="font-bold whitespace-nowrap text-base">{label}</span>
    </button>
  );
}
