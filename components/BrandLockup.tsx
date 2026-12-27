export function BrandLockup({
  variant = "dark",
  size = "md",
}: {
  variant?: "dark" | "light";
  size?: "sm" | "md";
}) {
  return (
    <span className={`kprc-brand-lockup kprc-brand-lockup--${variant} kprc-brand-lockup--${size}`}>
      <img className="kprc-brand-lockup__mark" src="/images/logo.png" alt="" aria-hidden="true" />
      <span className="kprc-brand-lockup__text">
        <strong className="kprc-brand-lockup__fa">پتروپالایش کنگان</strong>
        <span className="kprc-brand-lockup__en">KANGAN PETRO REFINING CO.</span>
      </span>
    </span>
  );
}
