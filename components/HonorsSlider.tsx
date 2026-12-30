"use client";

import { useState } from "react";
import { Icon } from "./Icon";
import { ScalesFrame } from "./ScalesFrame";
import type { Honor } from "@/lib/types";
import { asset } from "@/lib/assets";

/**
 * Interactive Museum Trophy Showcase: dark obsidian-emerald plinth stage
 * paired with crisp editorial spotlight typography and thumbnail selector.
 */
export function HonorsSlider({ items }: { items: Honor[] }) {
  const [index, setIndex] = useState(0);
  if (!items.length) return null;

  const active = items[index] ?? items[0];
  const count = items.length;

  return (
    <section
      className="kprc-honor-showcase"
      aria-label="ویترین افتخارات و تندیس‌های برگزیده"
    >
      <div className="kprc-honor-stage">
        <span className="kprc-honor-stage-badge">
          <i aria-hidden="true" />
          تندیس برگزیده
        </span>
        <ScalesFrame tone="brand" className="kprc-hash-frame--tight">
          <img
            key={active.id}
            alt={active.title}
            className="kprc-honor-stage-img"
            src={asset(active.image)}
          />
        </ScalesFrame>
      </div>

      <div className="kprc-honor-spotlight">
        <div className="kprc-honor-spot-head">
          <div className="kprc-cert-meta">
            <span className="kprc-cert-index">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="kprc-cert-rule" aria-hidden="true" />
            <span className="kprc-cert-recipient">پتروپالایش کنگان</span>
          </div>

          <h2 className="kprc-honor-spot-title">{active.title}</h2>

          {active.text?.trim() ? (
            <p className="kprc-honor-spot-text">{active.text.trim()}</p>
          ) : null}

          {active.items && active.items.length > 0 ? (
            <div className="kprc-cert-values">
              <span className="kprc-cert-values-label">محورهای تقدیر</span>
              <ul className="kprc-cert-values-list">
                {active.items.map((entry) => (
                  <li key={entry}>
                    <Icon name="checkCircle" className="kprc-cert-values-ic" />
                    <span>{entry.trim()}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="kprc-cert-pager">
          <div className="kprc-honor-thumbs" role="tablist" aria-label="انتخاب تندیس">
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                className={`kprc-honor-thumb${i === index ? " is-active" : ""}`}
                onClick={() => setIndex(i)}
              >
                <span className="kprc-honor-thumb-num">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>تندیس {i + 1}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="تندیس قبلی"
              onClick={() => setIndex((v) => (v - 1 + count) % count)}
              className="kprc-slider-btn"
            >
              <Icon name="chevronRight" className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="تندیس بعدی"
              onClick={() => setIndex((v) => (v + 1) % count)}
              className="kprc-slider-btn"
            >
              <Icon name="chevronLeft" className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
