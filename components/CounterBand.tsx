"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { ICONS, type IconName } from "./icons-data";

export type CounterItem = { id: string; icon: string; to: number; label: string };

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const toFa = (n: number) =>
  n.toLocaleString("en-US").replace(/\d/g, (d) => FA_DIGITS[Number(d)]);

export function CounterBand({ items }: { items: CounterItem[] }) {
  const bandRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [vals, setVals] = useState<number[]>(() => items.map(() => 0));

  useEffect(() => {
    const el = bandRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setStarted(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVals(items.map((i) => i.to));
      return;
    }
    const t0 = performance.now();
    const dur = 1800;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setVals(items.map((i) => Math.round(i.to * eased)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [started, items]);

  if (items.length === 0) return null;

  return (
    <div className="is-section is-box layout-no-mb" id="row-cont" ref={bandRef}>
      <div className="is-boxes">
        <div className="is-container layout-container">
          <div className="row">
            {items.map((c, i) => {
              const iconName: IconName =
                c.icon in ICONS ? (c.icon as IconName) : "chartGrowth";
              return (
                <div className="col-md-6 col-lg-3" key={c.id}>
                  <div className="counter-01">
                    <div className="icon">
                      <Icon name={iconName} className="icon text-4xl" />
                    </div>
                    <div className="custom-module">
                      <span className="animation number">{toFa(vals[i] ?? 0)}</span>
                      <span className="plus">+</span>
                    </div>
                    <h4 className="title">{c.label}</h4>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
