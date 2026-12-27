import Image from "next/image";

export function PageHero({
  image,
  title,
  subtitle,
  variant = "default",
  pb = false,
  en,
  children,
}: {
  image: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  variant?: "default" | "short";
  pb?: boolean;
  /** Subtle architectural English kicker above the title. */
  en?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="kprc-page-hero-shell relative overflow-hidden flex flex-col justify-center items-center z-5 rounded-2xl">
      {image ? (
        <Image
          alt=""
          aria-hidden="true"
          className="absolute inset-0 object-cover w-full h-full z-1"
          src={image}
          fill
          priority
          sizes="100vw"
        />
      ) : null}
      <div className="absolute inset-0 kprc-page-hero-overlay z-2" aria-hidden="true" />
      <div
        className={`relative z-5 flex flex-col items-center justify-center gap-3 text-center w-full ${
          variant === "short" ? "kprc-page-hero--short" : "kprc-page-hero"
        }${pb ? " pb-10" : ""}`}
      >
        {en ? <span className="kprc-hero-kicker" lang="en">{en}</span> : null}
        {title ? (
          <h1 className="kprc-hero-heading">{title}</h1>
        ) : null}
        <span className="kprc-hero-accent-rule" aria-hidden="true" />
        {subtitle ? (
          <p className="kprc-hero-subtitle">{subtitle}</p>
        ) : null}
        {children}
      </div>
    </section>
  );
}
