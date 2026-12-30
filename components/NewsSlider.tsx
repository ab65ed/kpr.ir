"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { asset } from "@/lib/assets";
import { formatJalali } from "@/lib/jalali";

export type NewsSlide = {
  id: string;
  title: string;
  description: string;
  image: string;
  createdAt: string;
};

const AUTO_MS = 6000;

function getCircularOffset(i: number, active: number, total: number): number {
  if (total <= 1) return 0;
  let diff = i - active;
  const half = total / 2;
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

function getSlot(diff: number): string {
  if (diff === 0) return "0";
  if (diff === 1) return "1";
  if (diff === -1) return "-1";
  if (diff === 2) return "2";
  if (diff === -2) return "-2";
  return diff > 0 ? "far-next" : "far-prev";
}

function formatTwoDigitFa(num: number): string {
  return String(num).padStart(2, "0").replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

/**
 * Full-width industrial-luxury 3D fanned coverflow news carousel.
 * Lower half of the stage rests across a full-bleed coarse-grain emerald horizon.
 */
export function NewsSlider({ items }: { items: NewsSlide[] }) {
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const pointerStartXRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const n = items.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const goNext = useCallback(() => {
    setIndex((i) => (n > 0 ? (i + 1) % n : 0));
  }, [n]);

  const goPrev = useCallback(() => {
    setIndex((i) => (n > 0 ? (i - 1 + n) % n : 0));
  }, [n]);

  useEffect(() => {
    if (n < 2 || isPaused || reduceMotion) return;
    const t = setInterval(goNext, AUTO_MS);
    return () => clearInterval(t);
  }, [n, isPaused, reduceMotion, goNext, index]);

  if (n === 0) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goNext();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goPrev();
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointerStartXRef.current = e.clientX;
    didDragRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartXRef.current === null) return;
    const dx = e.clientX - pointerStartXRef.current;
    if (Math.abs(dx) > 12) didDragRef.current = true;
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartXRef.current === null) return;
    const dx = e.clientX - pointerStartXRef.current;
    pointerStartXRef.current = null;
    if (Math.abs(dx) > 40) {
      // RTL: swiping right brings left (next) card forward; swiping left brings right (prev) card forward
      if (dx > 0) goNext();
      else goPrev();
    }
  };

  const handleCardClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (didDragRef.current) {
      e.preventDefault();
      didDragRef.current = false;
    }
  };

  return (
    <div
      className="kprc-nsl-band"
      role="region"
      aria-roledescription="carousel"
      aria-label="اخبار پتروپالایش کنگان"
      data-paused={isPaused ? "true" : "false"}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="kprc-nsl-horizon" aria-hidden="true" />

      <div
        className="kprc-nsl-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={() => {
          pointerStartXRef.current = null;
        }}
      >
        {items.map((e, i) => {
          const diff = getCircularOffset(i, index, n);
          const slot = getSlot(diff);
          const isCenter = slot === "0";
          const isWing = slot === "1" || slot === "-1" || slot === "2" || slot === "-2";

          const cardInner = (
            <>
              <div className="kprc-nsl-media">
                <img
                  src={asset(e.image)}
                  alt={e.title}
                  loading={isCenter ? "eager" : "lazy"}
                  draggable={false}
                />
              </div>
              <div className="kprc-nsl-scrim" aria-hidden="true" />
              <div className="kprc-nsl-top">
                <span className="kprc-nsl-date">{formatJalali(e.createdAt)}</span>
                <span className="kprc-nsl-idx" aria-hidden="true">
                  {formatTwoDigitFa(i + 1)}
                </span>
              </div>
              <div className="kprc-nsl-body">
                <h3 className="kprc-nsl-title">{e.title}</h3>
                <p className="kprc-nsl-excerpt">{e.description}</p>
                <span className="kprc-nsl-more">
                  مشاهده مشروح خبر
                  <Icon name="chevronLeft" className="kprc-nsl-more-ic" />
                </span>
              </div>
            </>
          );

          if (isCenter) {
            return (
              <Link
                key={e.id}
                href={`/events/${e.id}`}
                title={e.title}
                className="kprc-nsl-card"
                data-slot="0"
                onClick={handleCardClick}
              >
                {cardInner}
              </Link>
            );
          }

          if (isWing) {
            return (
              <button
                key={e.id}
                type="button"
                className="kprc-nsl-card"
                data-slot={slot}
                onClick={() => {
                  if (didDragRef.current) {
                    didDragRef.current = false;
                    return;
                  }
                  setIndex(i);
                }}
                aria-label={`نمایش خبر: ${e.title}`}
              >
                {cardInner}
              </button>
            );
          }

          return (
            <div
              key={e.id}
              className="kprc-nsl-card"
              data-slot={slot}
              aria-hidden="true"
            >
              {cardInner}
            </div>
          );
        })}
      </div>

      <div className="kprc-nsl-dock">
        <div className="kprc-nsl-arrows">
          <button
            type="button"
            className="kprc-nsl-btn"
            aria-label="خبر قبلی"
            onClick={goPrev}
          >
            <Icon name="chevronRight" className="w-5 h-5" />
          </button>
          <button
            type="button"
            className="kprc-nsl-btn"
            aria-label="خبر بعدی"
            onClick={goNext}
          >
            <Icon name="chevronLeft" className="w-5 h-5" />
          </button>
        </div>

        <div className="kprc-nsl-meta">
          <span className="kprc-nsl-counter" aria-live="polite">
            <strong>{formatTwoDigitFa(index + 1)}</strong>
            <span aria-hidden="true"> / </span>
            <span>{formatTwoDigitFa(n)}</span>
          </span>

          <div className="kprc-nsl-segs" role="tablist" aria-label="انتخاب خبر">
            {items.map((e, i) => {
              const active = i === index;
              return (
                <button
                  key={e.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`خبر ${i + 1}: ${e.title}`}
                  className={active ? "kprc-nsl-seg is-active" : "kprc-nsl-seg"}
                  onClick={() => setIndex(i)}
                >
                  {active && (
                    <span
                      key={index}
                      className="kprc-nsl-prog-fill"
                      style={{ animationDuration: `${AUTO_MS}ms` }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
