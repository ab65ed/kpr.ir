import Image from "next/image";

/**
 * Bilingual brand lockup (header + footer): flame mark first, then the
 * Persian name over the English descriptor. Sizes are driven by the
 * `--lockup-*` custom properties in app/globals.css.
 */
export function BrandLockup({ variant = "dark" }: { variant?: "dark" | "light" }) {
  return (
    <span className={`kprc-brand-lockup kprc-brand-lockup--${variant}`}>
      <Image
        className="kprc-brand-lockup__mark"
        src="/images/logo.png"
        alt=""
        aria-hidden="true"
        width={104}
        height={104}
      />
      <span className="kprc-brand-lockup__text">
        <strong className="kprc-brand-lockup__fa">پتروپالایش کنگان</strong>
        <span className="kprc-brand-lockup__en" lang="en">
          KANGAN PETRO REFINING CO.
        </span>
      </span>
    </span>
  );
}
