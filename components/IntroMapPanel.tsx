"use client";

import { useEffect, useRef, useState } from "react";

type MapState = "regional" | "kangan" | "offshore";

type Props = {
  locationTitle: string;
  locationSub: string;
  feedstockStat: string;
  feedstockUnit: string;
};

const STATES: { id: MapState; label: string }[] = [
  { id: "regional", label: "موقعیت کلی" },
  { id: "kangan", label: "منطقه کنگان" },
  { id: "offshore", label: "فاز ۱۲ پارس جنوبی" },
];

export function IntroMapPanel({ locationTitle, locationSub, feedstockStat, feedstockUnit }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [state, setState] = useState<MapState>("regional");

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

  const readout =
    state === "offshore"
      ? { title: "فاز ۱۲ پارس جنوبی", sub: `${feedstockStat} ${feedstockUnit}`, badge: "خوراک گاز" }
      : state === "kangan"
        ? { title: locationTitle || "منطقه کنگان", sub: locationSub, badge: "سایت مجتمع" }
        : { title: locationTitle || "منطقه کنگان", sub: locationSub, badge: "خلیج فارس" };

  return (
    <div
      ref={rootRef}
      className={`kprc-intro-map is-${state}${visible ? " is-visible" : ""}`}
    >
      <div className="kprc-intro-map-head">
        <span className="kprc-title-en" lang="en">GEOLOCATION · KPRC</span>
        <div className="kprc-intro-map-tabs" role="group" aria-label="حالت‌های نمایش نقشه">
          {STATES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={state === s.id}
              className={`kprc-intro-map-tab${state === s.id ? " is-active" : ""}`}
              onClick={() => setState(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="kprc-intro-map-stage">
        <svg className="kprc-intro-map-svg" viewBox="0 0 600 420" fill="none" role="img" aria-label="نقشه شماتیک موقعیت کنگان، عسلویه و فاز ۱۲ پارس جنوبی">
          <defs>
            <linearGradient id="kprcMapSea" x1="0" y1="0" x2="0" y2="420" gradientUnits="userSpaceOnUse">
              <stop stopColor="#0B2C2A" />
              <stop offset="1" stopColor="#071C22" />
            </linearGradient>
            <linearGradient id="kprcMapLand" x1="0" y1="0" x2="0" y2="260" gradientUnits="userSpaceOnUse">
              <stop stopColor="#123829" />
              <stop offset="1" stopColor="#0B241A" />
            </linearGradient>
          </defs>

          <rect width="600" height="420" fill="url(#kprcMapSea)" />
          <g className="kprc-map-grid" stroke="rgba(110,231,183,0.09)" strokeWidth="1">
            <path d="M0 70H600M0 140H600M0 210H600M0 280H600M0 350H600M100 0V420M200 0V420M300 0V420M400 0V420M500 0V420" />
          </g>

          <g className="kprc-map-camera">
            <path
              d="M0 0H600V198C550 206 520 188 480 202C442 215 420 238 380 232C340 226 316 202 272 212C232 221 210 250 168 248C120 246 96 220 48 230C28 234 12 244 0 250Z"
              fill="url(#kprcMapLand)"
            />
            <path
              d="M0 250C12 244 28 234 48 230C96 220 120 246 168 248C210 250 232 221 272 212C316 202 340 226 380 232C420 238 442 215 480 202C520 188 550 206 600 198"
              stroke="#52D985"
              strokeOpacity="0.62"
              strokeWidth="1.6"
            />
            <path d="M0 186C80 174 150 196 230 184" stroke="rgba(110,231,183,0.12)" strokeWidth="1" strokeDasharray="5 8" />
            <text x="86" y="118" fill="rgba(255,255,255,0.28)" className="kprc-map-label kprc-map-label--lg" fontSize="13" fontWeight="800">ایران</text>
            <text x="552" y="398" textAnchor="end" fill="rgba(110,231,183,0.35)" className="kprc-map-label kprc-map-label--sm" fontSize="10" fontWeight="700" letterSpacing="2">PERSIAN GULF</text>

            <g className="kprc-map-routes">
              <path d="M318 338 Q 290 286 246 226" stroke="#6EE7B7" strokeWidth="1.8" strokeDasharray="6 6" />
              <path d="M246 226 Q 330 206 422 232" stroke="rgba(110,231,183,0.45)" strokeWidth="1.4" strokeDasharray="4 6" />
              <text x="272" y="300" fill="#6EE7B7" className="kprc-map-label kprc-map-label--sm" fontSize="10" fontWeight="800">۱۵۰ کیلومتر</text>
              <text x="360" y="208" textAnchor="middle" fill="rgba(255,255,255,0.62)" className="kprc-map-label kprc-map-label--sm" fontSize="10" fontWeight="800">۶۵ کیلومتر</text>
            </g>

            <g className="kprc-map-marker kprc-map-marker--assaluyeh">
              <circle cx="422" cy="232" r="5" fill="#6EE7B7" />
              <circle cx="422" cy="232" r="11" stroke="rgba(110,231,183,0.4)" strokeWidth="1" />
              <text x="422" y="258" textAnchor="middle" fill="rgba(255,255,255,0.78)" className="kprc-map-label" fontSize="11" fontWeight="800">عسلویه</text>
            </g>

            <g className="kprc-map-marker kprc-map-marker--offshore">
              <circle cx="318" cy="338" r="8" stroke="#6EE7B7" strokeWidth="1.6" />
              <circle cx="318" cy="338" r="3.5" fill="#6EE7B7" />
              <text x="318" y="372" textAnchor="middle" fill="#6EE7B7" className="kprc-map-label" fontSize="11" fontWeight="800">فاز ۱۲ پارس جنوبی</text>
            </g>

            <g className="kprc-map-marker kprc-map-marker--site">
              <circle className="kprc-map-pulse" cx="246" cy="226" r="18" stroke="#52D985" strokeWidth="1.2" />
              <circle cx="246" cy="226" r="9" fill="#189748" stroke="#FFFFFF" strokeWidth="2" />
              <circle cx="246" cy="226" r="3" fill="#FFFFFF" />
              <text x="246" y="196" textAnchor="middle" fill="#FFFFFF" className="kprc-map-label kprc-map-label--lg" fontSize="12" fontWeight="900">منطقه کنگان</text>
            </g>
          </g>

          <g className="kprc-map-compass" stroke="rgba(110,231,183,0.45)" strokeWidth="1.2">
            <circle cx="550" cy="366" r="20" />
            <path d="M550 346V386M530 366H570" />
            <path d="M550 346L545 357H555Z" fill="#6EE7B7" stroke="none" />
            <text x="550" y="338" textAnchor="middle" fill="#6EE7B7" className="kprc-map-label kprc-map-label--sm" fontSize="9" fontWeight="800" stroke="none">N</text>
          </g>
        </svg>

        <div className="kprc-intro-map-readout" aria-live="polite">
          <span className="kprc-intro-map-badge">{readout.badge}</span>
          <strong>{readout.title}</strong>
          <span>{readout.sub}</span>
        </div>
      </div>
    </div>
  );
}
