"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

type Row = { label: string; values: string[] };

const FA_TO_EN: Record<string, string> = {
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4",
  "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
};

const toEn = (s: string) => s.replace(/[۰-۹]/g, (d) => FA_TO_EN[d] ?? d);

const pctOf = (s: string) => {
  // Convert Persian/Arabic digits (and ٫ decimal separator) BEFORE matching,
  // otherwise CMS values like «۹۹٫۹۲٪» never match the Latin-digit regex.
  const normalized = toEn(s).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace("٫", ".");
  const m = normalized.match(/(\d+(?:[.,]\d+)?)\s*٪/);
  return m ? Number(m[1].replace(",", ".")) : 0;
};

export function IdentityDossier({ rows }: { rows: Row[] }) {
  const rootRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [activeOwner, setActiveOwner] = useState<number | null>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    // Progressive enhancement: content is visible by default (no-JS safe).
    // Only arm the hidden entrance state when JS runs and the block is
    // still below the viewport, so it never flashes or stays blank.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      setVisible(true);
      return;
    }
    el.classList.add("is-armed");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const specs = rows.filter((r) => !/Utility|تأمین|تامین|سهامداران/.test(r.label));
  const utility = rows.find((r) => /Utility|تأمین|تامین/.test(r.label));
  const owners = rows.find((r) => /سهامداران/.test(r.label));
  const ownerValues = owners?.values ?? [];
  const ownerPcts = ownerValues.map(pctOf);
  if (rows.length === 0) return null;
  const dominant = ownerPcts.findIndex((p) => p > 50);

  return (
    <section
      ref={rootRef}
      className={`kprc-dossier${visible ? " is-visible" : ""}${activeOwner !== null ? " has-active" : ""}`}
    >
      <svg className="kprc-dossier-svg" viewBox="0 0 1200 620" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <g stroke="rgba(110,231,183,0.08)" strokeWidth="1">
          <path d="M0 155H1200M0 310H1200M0 465H1200M200 0V620M400 0V620M600 0V620M800 0V620M1000 0V620" />
        </g>
        <path d="M1090 40H1160V110M40 580H110V510" stroke="rgba(110,231,183,0.35)" strokeWidth="1.5" />
      </svg>

      <header className="kprc-dossier-head">
        <div>
          <span className="kprc-title-en kprc-title-en--light" lang="en">CORPORATE IDENTITY · PROFILE</span>
          <h3>اطلاعات شناسنامه‌ای مجتمع پتروپالایش کنگان</h3>
          <p>مشخصات رسمی طرح بازیابی اتان، ساختار تأمین یوتیلیتی و ترکیب سهامداران مجتمع پتروپالایش کنگان.</p>
        </div>
        <div className="kprc-dossier-crest" aria-hidden="true">
          <Image src="/images/logo.png" alt="" width={76} height={76} />
          <span lang="en">KPRC · CORPORATE DOSSIER</span>
        </div>
      </header>

      <div className="kprc-dossier-specs">
        {specs.map((row, i) => (
          <article key={`${row.label}-${i}`} className="kprc-dossier-spec" style={{ transitionDelay: `${i * 90}ms` }}>
            <span className="kprc-dossier-spec-index">{String(i + 1).padStart(2, "0")}</span>
            <span className="kprc-dossier-spec-label">{row.label}</span>
            <strong>{row.values.join(" · ")}</strong>
          </article>
        ))}
      </div>

      {utility && (
        <div className="kprc-dossier-utility" style={{ transitionDelay: `${specs.length * 90}ms` }}>
          <span className="kprc-dossier-utility-label">{utility.label}</span>
          <div className="kprc-dossier-utility-vals">
            {utility.values.map((v, i) => (
              <p key={`${v}-${i}`}>{v}</p>
            ))}
          </div>
        </div>
      )}

      {ownerValues.length > 0 && (
        <div className="kprc-dossier-owners" style={{ transitionDelay: `${(specs.length + 1) * 90}ms` }}>
          <div className="kprc-dossier-owners-head">
            <span className="kprc-dossier-utility-label">{owners?.label}</span>
            <span className="kprc-dossier-owners-count">{ownerValues.length} سهامدار</span>
          </div>
          <div className="kprc-dossier-bar" aria-hidden="true">
            {ownerValues.map((v, i) => (
              <span
                key={`${v}-${i}`}
                className={`kprc-dossier-bar-seg${activeOwner === i ? " is-active" : ""}${i === dominant ? " is-dominant" : ""}`}
                style={{ flexGrow: ownerPcts[i] > 0 ? Math.max(ownerPcts[i], 0.5) : 1 }}
              />
            ))}
          </div>
          <ul className="kprc-dossier-owner-list">
            {ownerValues.map((v, i) => (
              <li
                key={`${v}-${i}`}
                className={activeOwner === i ? "is-active" : ""}
                onMouseEnter={() => setActiveOwner(i)}
                onMouseLeave={() => setActiveOwner(null)}
              >
                <i aria-hidden="true" />
                <span>{v}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
