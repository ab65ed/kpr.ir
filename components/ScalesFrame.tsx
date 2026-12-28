import type { ReactNode } from "react";

/**
 * Reusable 4-corner intersecting (#) Scales frame matching the homepage CEO
 * portrait motif. Use tone="brand" on light surfaces and tone="mint" on dark
 * KPRC green surfaces.
 */
export function ScalesFrame({
  children,
  tone = "brand",
  className = "",
}: {
  children: ReactNode;
  tone?: "brand" | "mint";
  className?: string;
}) {
  return (
    <div
      className={`kprc-hash-frame kprc-hash-frame--${tone}${
        className ? ` ${className}` : ""
      }`}
    >
      <span className="kprc-hash-bar kprc-hash-bar--top" aria-hidden="true" />
      <span className="kprc-hash-bar kprc-hash-bar--bottom" aria-hidden="true" />
      <span className="kprc-hash-bar kprc-hash-bar--left" aria-hidden="true" />
      <span className="kprc-hash-bar kprc-hash-bar--right" aria-hidden="true" />
      <div className="kprc-hash-inner">{children}</div>
    </div>
  );
}
