"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { asset } from "@/lib/assets";
import { formatJalali } from "@/lib/jalali";

export type GalleryMediaItem = {
  id: string;
  title: string;
  description?: string;
  image: string;
  createdAt: string;
};

function formatTwoDigitFa(num: number): string {
  return String(num).padStart(2, "0").replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

/**
 * Luxury industrial photo exhibition for /multi-media:
 * - Act 1: Full-width Exhibition Stage + Thumbnail Filmstrip over coarse-grain emerald horizon
 * - Act 2: Asymmetric 12-column Architectural Bento Grid with optical clarity/zoom hover
 * - Act 3: Cinematic Full-Screen Lightbox with 1x/2x zoom, swipe, keyboard nav, and HD download
 */
export function MediaGalleryClient({
  items,
  en,
  sectionTitle,
}: {
  items: GalleryMediaItem[];
  en: string;
  sectionTitle: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);

  const pointerStartXRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const lastFocusRef = useRef<HTMLElement | null>(null);
  const lbCloseBtnRef = useRef<HTMLButtonElement | null>(null);

  const n = items.length;

  const goStageNext = useCallback(() => {
    setActiveIndex((i) => (n > 0 ? (i + 1) % n : 0));
  }, [n]);

  const goStagePrev = useCallback(() => {
    setActiveIndex((i) => (n > 0 ? (i - 1 + n) % n : 0));
  }, [n]);

  const openLightbox = useCallback((idx: number) => {
    lastFocusRef.current = document.activeElement as HTMLElement | null;
    setIsZoomed(false);
    setLightboxIndex(idx);
    setActiveIndex(idx);
  }, []);

  const closeLightbox = useCallback(() => {
    setIsZoomed(false);
    setLightboxIndex(null);
  }, []);

  const goLbNext = useCallback(() => {
    setIsZoomed(false);
    setLightboxIndex((i) => {
      if (i === null || n === 0) return i;
      const next = (i + 1) % n;
      setActiveIndex(next);
      return next;
    });
  }, [n]);

  const goLbPrev = useCallback(() => {
    setIsZoomed(false);
    setLightboxIndex((i) => {
      if (i === null || n === 0) return i;
      const prev = (i - 1 + n) % n;
      setActiveIndex(prev);
      return prev;
    });
  }, [n]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    lbCloseBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goLbNext();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goLbPrev();
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setIsZoomed(true);
      } else if (e.key === "-") {
        e.preventDefault();
        setIsZoomed(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      lastFocusRef.current?.focus?.();
    };
  }, [lightboxIndex, closeLightbox, goLbNext, goLbPrev]);

  if (n === 0) return null;

  const activeItem = items[activeIndex] ?? items[0];
  const lbItem = lightboxIndex !== null ? items[lightboxIndex] ?? null : null;

  const onSwipeDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointerStartXRef.current = e.clientX;
    didDragRef.current = false;
  };

  const onSwipeMove = (e: React.PointerEvent<HTMLElement>) => {
    if (pointerStartXRef.current === null) return;
    if (Math.abs(e.clientX - pointerStartXRef.current) > 12) {
      didDragRef.current = true;
    }
  };

  const makeSwipeUp =
    (nextFn: () => void, prevFn: () => void) => (e: React.PointerEvent<HTMLElement>) => {
      if (pointerStartXRef.current === null) return;
      const dx = e.clientX - pointerStartXRef.current;
      pointerStartXRef.current = null;
      if (Math.abs(dx) > 40) {
        if (dx > 0) nextFn();
        else prevFn();
      }
    };

  return (
    <>
      {/* ═══ Act 1: Monumental Exhibition Stage + Emerald Horizon + Filmstrip ═══ */}
      <section
        className="kprc-gal-stage-band"
        aria-label="نمایشگاه تصاویر برگزیده"
      >
        <div className="kprc-gal-head">
          <div className="kprc-gal-head-copy">
            <div className="kprc-gal-kicker-row">
              <span className="kprc-gal-dot" aria-hidden="true" />
              <span className="kprc-gal-rule" aria-hidden="true" />
              <span className="kprc-gal-kicker" lang="en">
                {en || "INDUSTRIAL EXHIBITION"}
              </span>
            </div>
            <h2 className="kprc-gal-heading">{sectionTitle || "آرشیو تصاویر مجتمع"}</h2>
          </div>

          <div className="kprc-gal-head-meta">
            <span className="kprc-gal-count-pill">
              {formatTwoDigitFa(n)} قاب ثبت‌شده
            </span>
            <span className="kprc-gal-live-counter" aria-live="polite">
              <strong>{formatTwoDigitFa(activeIndex + 1)}</strong>
              <span aria-hidden="true"> / </span>
              <span>{formatTwoDigitFa(n)}</span>
            </span>
            <button
              type="button"
              className="kprc-gal-expand-cta"
              onClick={() => openLightbox(activeIndex)}
            >
              <Icon name="expand" className="w-4 h-4" />
              نمای تمام‌صفحه
            </button>
          </div>
        </div>

        <div className="kprc-gal-stage-wrap">
          <div className="kprc-gal-horizon" aria-hidden="true" />

          <div className="kprc-gal-stage-inner">
            <div
              className="kprc-gal-stage-frame"
              onPointerDown={onSwipeDown}
              onPointerMove={onSwipeMove}
              onPointerUp={makeSwipeUp(goStageNext, goStagePrev)}
              onPointerCancel={() => {
                pointerStartXRef.current = null;
              }}
            >
              <button
                type="button"
                className="kprc-gal-stage-media-btn"
                onClick={() => {
                  if (didDragRef.current) {
                    didDragRef.current = false;
                    return;
                  }
                  openLightbox(activeIndex);
                }}
                aria-label={`بزرگ‌نمایی تصویر: ${activeItem.title}`}
              >
                <div className="kprc-gal-stage-media" key={activeItem.id}>
                  <img
                    className="kprc-gal-stage-img"
                    src={asset(activeItem.image)}
                    alt={activeItem.title}
                    draggable={false}
                  />
                </div>
              </button>

              <div className="kprc-gal-scrim" aria-hidden="true" />

              <div className="kprc-gal-stage-top">
                <span className="kprc-gal-glass-pill">
                  {formatJalali(activeItem.createdAt)}
                </span>
                <div className="kprc-gal-stage-top-end">
                  <span className="kprc-gal-idx-stamp">
                    {formatTwoDigitFa(activeIndex + 1)}
                  </span>
                  <button
                    type="button"
                    className="kprc-gal-icon-btn"
                    onClick={() => openLightbox(activeIndex)}
                    aria-label="باز کردن نمایش تمام‌صفحه"
                  >
                    <Icon name="expand" className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {n > 1 && (
                <>
                  <button
                    type="button"
                    className="kprc-gal-nav-btn is-prev"
                    aria-label="تصویر قبلی"
                    onClick={goStagePrev}
                  >
                    <Icon name="chevronRight" className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    className="kprc-gal-nav-btn is-next"
                    aria-label="تصویر بعدی"
                    onClick={goStageNext}
                  >
                    <Icon name="chevronLeft" className="w-5 h-5" />
                  </button>
                </>
              )}

              <div className="kprc-gal-stage-foot">
                <div className="kprc-gal-stage-caption">
                  <span className="kprc-gal-stage-accent" aria-hidden="true" />
                  <div>
                    <h3 className="kprc-gal-stage-title">{activeItem.title}</h3>
                    {activeItem.description?.trim() ? (
                      <p className="text-xs text-white/80 m-0 mt-1 line-clamp-2">
                        {activeItem.description.trim()}
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="kprc-gal-stage-actions">
                  <button
                    type="button"
                    className="kprc-gal-act-btn"
                    onClick={() => openLightbox(activeIndex)}
                  >
                    <Icon name="expand" className="w-4 h-4" />
                    <span>بزرگ‌نمایی</span>
                  </button>
                  <a
                    href={asset(activeItem.image)}
                    download
                    className="kprc-gal-act-btn is-ghost"
                  >
                    <Icon name="download" className="w-4 h-4" />
                    <span>دانلود</span>
                  </a>
                </div>
              </div>
            </div>

            <div
              className="kprc-gal-strip"
              role="tablist"
              aria-label="انتخاب قاب نمایشگاهی"
            >
              {items.map((item, i) => {
                const isActive = i === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`نمایش قاب ${i + 1}: ${item.title}`}
                    className={isActive ? "kprc-gal-thumb is-active" : "kprc-gal-thumb"}
                    onClick={() => setActiveIndex(i)}
                  >
                    <img src={asset(item.image)} alt="" loading="lazy" draggable={false} />
                    <span className="kprc-gal-thumb-idx" aria-hidden="true">
                      {formatTwoDigitFa(i + 1)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ═══ Act 2: Asymmetric 12-Column Architectural Bento Archive ═══ */}
      <section className="kprc-gal-bento-band" aria-label="آلبوم کامل تصاویر">
        <div className="kprc-gal-bento-head">
          <div className="kprc-gal-head-copy">
            <div className="kprc-gal-kicker-row">
              <span className="kprc-gal-dot" aria-hidden="true" />
              <span className="kprc-gal-rule" aria-hidden="true" />
              <span className="kprc-gal-kicker" lang="en">
                ARCHIVE COLLECTION
              </span>
            </div>
            <h2 className="kprc-gal-heading">نمای معماری آلبوم تصاویر</h2>
          </div>
          <p className="kprc-gal-bento-hint">
            برای بزرگ‌نمایی و دانلود روی هر قاب کلیک کنید
          </p>
        </div>

        <div className="kprc-gal-bento">
          {items.map((item, i) => {
            const isSynced = i === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                className={isSynced ? "kprc-gal-tile is-synced" : "kprc-gal-tile"}
                onClick={() => openLightbox(i)}
                aria-label={`باز کردن تصویر: ${item.title}`}
              >
                <div className="kprc-gal-tile-media">
                  <img
                    src={asset(item.image)}
                    alt={item.title}
                    loading="lazy"
                    draggable={false}
                  />
                </div>
                <div className="kprc-gal-tile-scrim" aria-hidden="true" />

                <div className="kprc-gal-tile-top">
                  <div className="kprc-gal-tile-badges">
                    <span className="kprc-gal-idx-stamp">
                      {formatTwoDigitFa(i + 1)}
                    </span>
                    {isSynced && (
                      <span className="kprc-gal-synced-pill">
                        <span className="kprc-gal-synced-dot" aria-hidden="true" />
                        منتخب استیج
                      </span>
                    )}
                  </div>
                  <span className="kprc-gal-lens-pill" aria-hidden="true">
                    <Icon name="expand" className="w-3.5 h-3.5" />
                    مشاهده
                  </span>
                </div>

                <div className="kprc-gal-tile-body">
                  <span className="kprc-gal-tile-date">
                    {formatJalali(item.createdAt)}
                  </span>
                  <h3 className="kprc-gal-tile-title">{item.title}</h3>
                  <span className="kprc-gal-tile-bar" aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ═══ Act 3: Cinematic Full-Screen Lightbox ═══ */}
      {lbItem && lightboxIndex !== null && (
        <div
          className="kprc-gal-lb"
          role="dialog"
          aria-modal="true"
          aria-label={lbItem.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
        >
          <div className="kprc-gal-lb-bar">
            <div className="kprc-gal-lb-info">
              <span className="kprc-gal-lb-counter">
                <strong>{formatTwoDigitFa(lightboxIndex + 1)}</strong>
                <span aria-hidden="true"> / </span>
                <span>{formatTwoDigitFa(n)}</span>
              </span>
              <span className="kprc-gal-lb-sep" aria-hidden="true" />
              <span className="kprc-gal-lb-date">
                {formatJalali(lbItem.createdAt)}
              </span>
              <span className="kprc-gal-lb-title">
                {lbItem.title}
                {lbItem.description?.trim() ? ` — ${lbItem.description.trim()}` : ""}
              </span>
            </div>

            <div className="kprc-gal-lb-tools">
              <button
                type="button"
                className={isZoomed ? "kprc-gal-lb-act is-active" : "kprc-gal-lb-act"}
                aria-pressed={isZoomed}
                aria-label={isZoomed ? "بازگشت به اندازه عادی" : "بزرگ‌نمایی ۲ برابر"}
                onClick={() => setIsZoomed((z) => !z)}
              >
                <Icon
                  name={isZoomed ? "minusCircle" : "searchPlus"}
                  className="w-4 h-4"
                />
                <span className="kprc-gal-lb-act-lbl">
                  {isZoomed ? "۱×" : "۲×"}
                </span>
              </button>
              <a
                href={asset(lbItem.image)}
                download
                className="kprc-gal-lb-act"
                aria-label="دانلود تصویر با کیفیت اصلی"
              >
                <Icon name="download" className="w-4 h-4" />
                <span className="kprc-gal-lb-act-lbl">دانلود</span>
              </a>
              <button
                ref={lbCloseBtnRef}
                type="button"
                className="kprc-gal-lb-act is-close"
                aria-label="بستن نمایشگر"
                onClick={closeLightbox}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          <div
            className="kprc-gal-lb-canvas"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeLightbox();
            }}
            onPointerDown={onSwipeDown}
            onPointerMove={onSwipeMove}
            onPointerUp={makeSwipeUp(goLbNext, goLbPrev)}
            onPointerCancel={() => {
              pointerStartXRef.current = null;
            }}
          >
            {n > 1 && (
              <>
                <button
                  type="button"
                  className="kprc-gal-nav-btn is-lb-prev"
                  aria-label="تصویر قبلی"
                  onClick={goLbPrev}
                >
                  <Icon name="chevronRight" className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  className="kprc-gal-nav-btn is-lb-next"
                  aria-label="تصویر بعدی"
                  onClick={goLbNext}
                >
                  <Icon name="chevronLeft" className="w-5 h-5" />
                </button>
              </>
            )}

            <div
              className={
                isZoomed ? "kprc-gal-lb-img-wrap is-zoomed" : "kprc-gal-lb-img-wrap"
              }
              key={lbItem.id}
              onClick={() => {
                if (didDragRef.current) {
                  didDragRef.current = false;
                  return;
                }
                setIsZoomed((z) => !z);
              }}
            >
              <img
                className="kprc-gal-lb-img"
                src={asset(lbItem.image)}
                alt={lbItem.title}
                draggable={false}
              />
            </div>
          </div>

          <div
            className="kprc-gal-lb-strip"
            role="tablist"
            aria-label="پرش سریع بین تصاویر"
          >
            {items.map((item, i) => {
              const active = i === lightboxIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`تصویر ${i + 1}: ${item.title}`}
                  className={active ? "kprc-gal-lb-thumb is-active" : "kprc-gal-lb-thumb"}
                  onClick={() => {
                    setIsZoomed(false);
                    setLightboxIndex(i);
                    setActiveIndex(i);
                  }}
                >
                  <img src={asset(item.image)} alt="" draggable={false} />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
