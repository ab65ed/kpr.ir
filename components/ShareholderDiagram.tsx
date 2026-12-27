"use client";

import { useEffect, useRef, useState } from "react";

type Holder = {
  id: string;
  pct: string;
  name: string;
  kind: string;
  side: "start" | "end";
  row: 0 | 1 | 2;
  color: string;
  arc: [number, number];
  path: string;
  dot: [number, number];
};

const polar = (cx: number, cy: number, r: number, deg: number) => {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
};

const arcPath = (a0: number, a1: number, r = 170) => {
  const [x0, y0] = polar(600, 320, r, a0);
  const [x1, y1] = polar(600, 320, r, a1);
  return `M ${x0} ${y0} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};

const HOLDERS: Holder[] = [
  {
    id: "taban",
    pct: "۹۹٫۹۲٪",
    name: "شرکت پتروشیمی تابان فردا",
    kind: "سهامی عام",
    side: "start",
    row: 0,
    color: "#094C22",
    arc: [300, 440],
    path: "M 726 206 C 780 206 786 96 840 96",
    dot: [840, 96],
  },
  {
    id: "ofogh",
    pct: "۰٫۰۱٪",
    name: "شرکت افق زرین محاسب",
    kind: "سهامی خاص",
    side: "start",
    row: 1,
    color: "#EF4F23",
    arc: [440, 475],
    path: "M 770 320 H 840",
    dot: [840, 320],
  },
  {
    id: "pars",
    pct: "۰٫۰۱٪",
    name: "شرکت توسعه نفت موارد پیش کسوتان پارس دارخوین",
    kind: "سهامی خاص",
    side: "start",
    row: 2,
    color: "#189748",
    arc: [475, 540],
    path: "M 726 434 C 780 434 786 544 840 544",
    dot: [840, 544],
  },
  {
    id: "saba",
    pct: "۰٫۰۱٪",
    name: "شرکت مجتمع صنعتی نفت و گاز صبا جم کنگان",
    kind: "سهامی خاص",
    side: "end",
    row: 2,
    color: "#0F6A31",
    arc: [540, 595],
    path: "M 474 434 C 420 434 414 544 360 544",
    dot: [360, 544],
  },
  {
    id: "nour",
    pct: "۰٫۰۱٪",
    name: "شرکت توسعه نفت و گاز نوریدجم جم",
    kind: "سهامی خاص",
    side: "end",
    row: 1,
    color: "#8C9993",
    arc: [595, 640],
    path: "M 430 320 H 360",
    dot: [360, 320],
  },
  {
    id: "karoon",
    pct: "۰٫۰۱٪",
    name: "شرکت توسعه نفت و گاز صبا کارون",
    kind: "سهامی خاص",
    side: "end",
    row: 0,
    color: "#CFD8D4",
    arc: [640, 660],
    path: "M 474 206 C 420 206 414 96 360 96",
    dot: [360, 96],
  },
];

export function ShareholderDiagram() {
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
      className={`kprc-shareholders${visible ? " is-visible" : ""}${active ? " has-active" : ""}`}
    >
      <svg className="kprc-shareholders-svg" viewBox="0 0 1200 640" fill="none" aria-hidden="true">
        <g className="kprc-sh-guides">
          <circle cx="600" cy="320" r="206" stroke="rgba(110,231,183,0.18)" strokeWidth="1" strokeDasharray="4 12" />
          <circle cx="600" cy="320" r="120" stroke="rgba(15,38,28,0.08)" strokeWidth="1" />
        </g>
        <g className="kprc-sh-arcs">
          {HOLDERS.map((h, i) => (
            <path
              key={h.id}
              d={arcPath(...h.arc)}
              className={`kprc-sh-arc${active === h.id ? " is-active" : ""}`}
              stroke={h.color}
              strokeWidth={active === h.id ? 24 : 18}
              strokeLinecap="round"
              style={{ transitionDelay: `${i * 80}ms` }}
            />
          ))}
        </g>
        <g className="kprc-sh-links">
          {HOLDERS.map((h, i) => (
            <g
              key={h.id}
              className={`kprc-sh-link${active === h.id ? " is-active" : ""}`}
              style={{ transitionDelay: `${i * 100}ms` }}
            >
              <path
                d={h.path}
                stroke={active === h.id ? "#189748" : "rgba(9,76,34,0.55)"}
                strokeWidth={active === h.id ? 2.6 : 1.6}
              />
              <circle cx={h.dot[0]} cy={h.dot[1]} r={active === h.id ? 7 : 5} fill={active === h.id ? "#52D985" : "#094C22"} />
            </g>
          ))}
        </g>
      </svg>

      <div className="kprc-shareholders-core">
        <div className="kprc-shareholders-core-photo" aria-hidden="true" />
        <span className="kprc-shareholders-core-en" lang="en">KPRC · SHAREHOLDERS</span>
        <strong>سهامداران</strong>
        <span>شرکت پتروپالایش کنگان</span>
      </div>

      {HOLDERS.map((h, i) => (
        <article
          key={h.id}
          className={`kprc-shareholders-card kprc-sh-card--${h.side}${active === h.id ? " is-active" : ""}`}
          style={{ top: `${[15, 50, 85][h.row]}%`, transitionDelay: `${i * 90}ms` }}
          onMouseEnter={() => setActive(h.id)}
          onMouseLeave={() => setActive(null)}
        >
          <span className="kprc-sh-card-pct">{h.pct}</span>
          <span className="kprc-sh-card-body">
            <strong>{h.name}</strong>
            <em>{h.kind}</em>
          </span>
        </article>
      ))}
    </div>
  );
}
