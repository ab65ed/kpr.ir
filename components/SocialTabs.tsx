"use client";

import { useState } from "react";
import { Icon } from "./Icon";
import { asset } from "@/lib/assets";
import type { SocialResponsibility } from "@/lib/types";

export function SocialTabs({ items }: { items: SocialResponsibility[] }) {
  const [selectedId, setSelectedId] = useState(items[0]?.id ?? "");
  const activeIdx = Math.max(
    0,
    items.findIndex((item) => item.id === selectedId),
  );
  const active = items[activeIdx] ?? items[0];

  if (!items.length || !active) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setSelectedId(items[(activeIdx + 1) % items.length].id);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setSelectedId(items[(activeIdx - 1 + items.length) % items.length].id);
    }
  };

  return (
    <section className="flex flex-col gap-6 kprc-rv" aria-label="حوزه‌های مسئولیت اجتماعی">
      <div
        className="kprc-csr-tabs"
        role="tablist"
        aria-label="انتخاب حوزه مسئولیت اجتماعی"
        onKeyDown={handleKeyDown}
      >
        {items.map((item) => {
          const isSelected = item.id === active.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setSelectedId(item.id)}
              className={`kprc-csr-tab ${isSelected ? "kprc-csr-tab--active" : ""}`}
            >
              {item.icon ? (
                <span className="kprc-csr-tab-icon">
                  <img
                    src={asset(item.icon)}
                    alt=""
                    className="w-full h-full object-contain"
                    loading="lazy"
                  />
                </span>
              ) : null}
              <span className="text-center text-sm leading-6">{item.title}</span>
            </button>
          );
        })}
      </div>

      <article key={active.id} className="kprc-port-card kprc-csr-panel-anim" role="tabpanel">
        <div className="kprc-ph-body">
          <div className="flex flex-col gap-2">
            <div className="kprc-cert-meta">
              <span className="kprc-cert-index">
                {String(activeIdx + 1).padStart(2, "0")}
              </span>
              <span className="kprc-cert-rule" aria-hidden="true" />
              <span className="kprc-cert-recipient">CSR COMMITMENTS</span>
            </div>
            <h3 className="kprc-ph-title">
              مسئولیت‌های اجتماعی {active.title} عبارتند از
            </h3>
            {active.description?.trim() ? (
              <p className="kprc-ph-prose">{active.description.trim()}</p>
            ) : null}
          </div>

          <ul className="kprc-csr-checklist grid grid-cols-2 <md:grid-cols-1 gap-3.5 list-none p-0 m-0">
            {active.items.map((entry, idx) => (
              <li key={idx} className="kprc-csr-item-card">
                <Icon
                  name="checkCircle"
                  className="text-primary-200 shrink-0 w-4 h-4 mt-1.5"
                />
                <span className="text-sm leading-7 text-black-500 font-medium">
                  {entry}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </article>
    </section>
  );
}
