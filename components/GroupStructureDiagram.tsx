"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

type Subsidiary = {
  id: string;
  name: string;
  logo: string;
  index: string;
  code: string;
};

const SUBSIDIARIES: Subsidiary[] = [
  { id: "ampc", name: "شرکت پتروشیمی آلی مهستان", logo: "/images/partners/ampc.png", index: "۰۱", code: "AMPC" },
  { id: "negin", name: "شرکت نفت نگین مهستان کنگان", logo: "/images/partners/negin.png", index: "۰۲", code: "NMC" },
  { id: "soroush", name: "شرکت سروش مهستان صلبویه", logo: "/images/partners/soroush.png", index: "۰۳", code: "SMC" },
  { id: "kpdc", name: "شرکت توسعه و پتروپالایش کنگان", logo: "/images/partners/kpdc.png", index: "۰۴", code: "KPDC" },
];

const BRANCH_X = [1050, 750, 450, 150];

export function GroupStructureDiagram() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState<string | null>(null);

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

  return (
    <div
      ref={rootRef}
      className={`kprc-group${visible ? " is-visible" : ""}${active ? " has-active" : ""}`}
    >
      <svg className="kprc-group-svg" viewBox="0 0 1200 560" fill="none" aria-hidden="true">
        <g className="kprc-group-guides">
          <circle cx="600" cy="210" r="148" stroke="rgba(110,231,183,0.18)" strokeWidth="1" strokeDasharray="4 12" />
          <circle cx="600" cy="210" r="92" stroke="rgba(15,38,28,0.07)" strokeWidth="1" />
        </g>
        <path className="kprc-group-trunk" d="M600 132 V210" stroke="#094C22" strokeWidth="2" />
        <path className="kprc-group-bus" d="M150 210 H1050" stroke="#094C22" strokeWidth="2" />
        {SUBSIDIARIES.map((s, i) => (
          <g key={s.id} className={`kprc-group-branch${active === s.id ? " is-active" : ""}`} style={{ transitionDelay: `${i * 110}ms` }}>
            <path
              d={`M ${BRANCH_X[i]} 210 V 296`}
              stroke={active === s.id ? "#189748" : "rgba(9,76,34,0.55)"}
              strokeWidth={active === s.id ? 2.8 : 1.8}
            />
            <circle cx={BRANCH_X[i]} cy="210" r={active === s.id ? 6 : 4} fill={active === s.id ? "#52D985" : "#094C22"} />
            <circle cx={BRANCH_X[i]} cy="296" r={active === s.id ? 7 : 5} fill={active === s.id ? "#52D985" : "#094C22"} />
          </g>
        ))}
      </svg>

      <div className="kprc-group-root">
        <span className="kprc-group-root-img">
          <Image src="/images/logo.png" alt="" width={108} height={108} />
        </span>
        <span className="kprc-group-root-copy">
          <em lang="en">KPRC · HOLDING STRUCTURE</em>
          <strong>شرکت پتروپالایش کنگان</strong>
        </span>
      </div>

      {SUBSIDIARIES.map((s, i) => (
        <article
          key={s.id}
          className={`kprc-group-card${active === s.id ? " is-active" : ""}`}
          style={{ right: `${1.5 + i * 25}%`, transitionDelay: `${i * 110}ms` }}
          onMouseEnter={() => setActive(s.id)}
          onMouseLeave={() => setActive(null)}
        >
          <span className="kprc-group-card-logo">
            <Image src={s.logo} alt="" width={152} height={152} />
          </span>
          <span className="kprc-group-card-meta">
            <span className="kprc-group-card-index">{s.index}</span>
            <span className="kprc-group-card-code" lang="en">{s.code}</span>
          </span>
          <strong className="kprc-group-card-name">{s.name}</strong>
        </article>
      ))}
    </div>
  );
}
