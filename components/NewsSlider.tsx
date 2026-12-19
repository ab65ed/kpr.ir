"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { asset } from "@/lib/assets";
import { formatJalali } from "@/lib/jalali";

type NewsSlide = {
  id: string;
  title: string;
  description: string;
  image: string;
  createdAt: string;
};

const AUTO_MS = 6000;

/**
 * Home news slider — one slide at a time on an RTL track (positive
 * translateX = next slide), auto-advancing, with prev/next buttons and a
 * counter. Every active CMS event is a slide.
 */
export function NewsSlider({ items }: { items: NewsSlide[] }) {
  const [index, setIndex] = useState(0);
  const n = items.length;

  useEffect(() => {
    if (n < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % n), AUTO_MS);
    return () => clearInterval(t);
  }, [n]);

  if (n === 0) return null;

  return (
    <div className="kprc-nsl flex flex-col h-full">
      <div className="kprc-nsl-viewport">
        <div
          className="kprc-nsl-track"
          style={{ transform: `translateX(${index * 100}%)` }}
        >
          {items.map((e) => (
            <div className="kprc-nsl-slide" key={e.id}>
              <Link
                href={`/events/${e.id}`}
                title={e.title}
                className="kprc-nsl-card block bg-white rounded-3xl shadow-xl overflow-hidden"
              >
                <div className="kprc-nsl-pic">
                  <img src={asset(e.image)} alt={e.title} loading="lazy" />
                </div>
                <div className="kprc-nsl-body p-6 flex flex-col gap-3">
                  <span className="w-fit bg-primary-500/10 text-primary-400 rounded-full px-4 py-2 text-xs font-bold leading-6">
                    {formatJalali(e.createdAt)}
                  </span>
                  <h4 className="kprc-nsl-title text-black-500">{e.title}</h4>
                  <p className="kprc-nsl-excerpt text-sm kprc-text-muted leading-7">
                    {e.description}
                  </p>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>

      <div className="kprc-nsl-controls flex items-center justify-between">
        <div className="flex gap-3">
          <button
            type="button"
            className="kprc-nsl-btn"
            aria-label="خبر قبلی"
            onClick={() => setIndex((i) => (i - 1 + n) % n)}
          >
            <Icon name="chevronRight" className="w-5 h-5" />
          </button>
          <button
            type="button"
            className="kprc-nsl-btn"
            aria-label="خبر بعدی"
            onClick={() => setIndex((i) => (i + 1) % n)}
          >
            <Icon name="chevronLeft" className="w-5 h-5" />
          </button>
        </div>
        <span className="bg-primary-500/10 text-primary-400 rounded-full px-4 py-2 text-xs font-bold leading-6">
          {index + 1} از {n}
        </span>
      </div>
    </div>
  );
}
