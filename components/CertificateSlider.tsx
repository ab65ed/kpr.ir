"use client";

import { useState } from "react";
import { Icon } from "./Icon";
import { ScalesFrame } from "./ScalesFrame";
import type { Certificate } from "@/lib/types";
import { asset } from "@/lib/assets";

/**
 * The certificate carousel: luminous card container with high-contrast
 * 44x44px slider controls and clean RTL presentation.
 */
export function CertificateSlider({ items }: { items: Certificate[] }) {
  const [index, setIndex] = useState(0);
  const count = Math.max(items.length, 1);

  return (
    <div className="kprc-cert-card flex flex-col items-stretch gap-6 w-full max-w-240 p-8 <md:p-4 self-center">
      <div className="overflow-hidden" dir="ltr">
        <div
          className="transform transition-transform duration-500 flex items-center"
          dir="ltr"
          style={{
            width: `${count * 100}%`,
            transform: `translateX(-${index * (100 / count)}%)`,
          }}
        >
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center flex-row-reverse"
              dir="rtl"
              style={{ width: `${100 / count}%` }}
            >
              <div className="kprc-cert-media grow-1 basis-50">
                <ScalesFrame tone="brand" className="kprc-hash-frame--tight">
                  <div className="kprc-cert-media-frame">
                    <img
                      alt={item.title}
                      className="absolute inset-0 w-full h-full object-contain bg-white"
                      src={asset(item.image)}
                    />
                  </div>
                </ScalesFrame>
              </div>
              <div className="kprc-cert-content grow-2 basis-100">
                <header className="kprc-cert-head">
                  <div className="kprc-cert-meta">
                    <span className="kprc-cert-index">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="kprc-cert-rule" aria-hidden="true" />
                    {item.description?.trim() ? (
                      <span className="kprc-cert-recipient">
                        {item.description.trim()}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="kprc-cert-title">{item.title}</h2>
                  {item.subtitle?.trim() ? (
                    <p className="kprc-cert-subtitle">{item.subtitle.trim()}</p>
                  ) : null}
                </header>

                {item.text?.trim() ? (
                  <p className="kprc-cert-body">{item.text.trim()}</p>
                ) : null}

                {item.items && item.items.length > 0 ? (
                  <div className="kprc-cert-values">
                    <span className="kprc-cert-values-label">ارزش‌های سازمان</span>
                    <ul className="kprc-cert-values-list">
                      {item.items.map((entry) => (
                        <li key={entry}>
                          <Icon name="checkCircle" className="kprc-cert-values-ic" />
                          <span>{entry.trim()}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="kprc-cert-pager">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="گواهینامه قبلی"
            onClick={() => setIndex((value) => Math.max(0, value - 1))}
            className="kprc-slider-btn"
          >
            <Icon name="chevronRight" className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="گواهینامه بعدی"
            onClick={() => setIndex((value) => Math.min(count - 1, value + 1))}
            className="kprc-slider-btn"
          >
            <Icon name="chevronLeft" className="w-5 h-5" />
          </button>
        </div>
        <span className="kprc-cert-counter">
          <strong>{String(index + 1).padStart(2, "0")}</strong>
          <span>/ {String(count).padStart(2, "0")}</span>
        </span>
      </div>
    </div>
  );
}
