"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import type { HeroSlideItem } from "@/lib/api";

const DURATION = 6500;

export function HeroSlider({ slides }: { slides: HeroSlideItem[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setActive((a) => (a + 1) % slides.length), DURATION);
    return () => clearInterval(t);
  }, [paused, slides.length]);

  if (slides.length === 0) return null;

  const go = (i: number) => setActive((i + slides.length) % slides.length);

  return (
    <section
      className={"kprc-hero" + (paused ? " is-paused" : "")}
      aria-label="اسلایدر معرفی"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="kprc-hero-slides">
        {slides.map((s, i) => (
          <div
            key={s.id}
            className={"kprc-hero-slide" + (i === active ? " active" : "")}
            aria-hidden={i !== active}
            inert={i !== active}
          >
            <div className="kprc-hero-bg">
              <img src={s.img} alt="" loading={i === 0 ? "eager" : "lazy"} />
            </div>
            <div className="kprc-hero-caption">
              <div className="education-banner-text">
                <span className="kprc-hero-kicker" lang="en">KPRC · SOUTH PARS</span>
                <h1 className="title">
                  {s.title[0]?.trim() ? `${s.title[0].trim()} ` : ""}
                  {s.title[1]?.trim() ? (
                    <span className="color-accent">{s.title[1].trim()}</span>
                  ) : null}
                  {s.title[2]?.trim() ? ` ${s.title[2].trim()}` : ""}
                </h1>
                {s.desc ? <p className="description">{s.desc}</p> : null}
                {s.cta ? (
                  <Link className="button-01 btn-color1 kprc-hero-cta" href={s.cta.href}>
                    <span>{s.cta.label}</span>
                    <Icon name="chevronLeft" className="icon w-4 h-4 kprc-hero-cta-ic" />
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>

      {slides.length > 1 ? (
        <>
          <button
            type="button"
            className="kprc-hero-arrow prev"
            aria-label="اسلاید قبلی"
            onClick={() => go(active - 1)}
          >
            <Icon name="chevronRight" className="icon text-2xl" />
          </button>
          <button
            type="button"
            className="kprc-hero-arrow next"
            aria-label="اسلاید بعدی"
            onClick={() => go(active + 1)}
          >
            <Icon name="chevronLeft" className="icon text-2xl" />
          </button>

          <div
            className="kprc-hero-dots"
            role="tablist"
            aria-label="انتخاب اسلاید"
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") go(active + 1);
              else if (e.key === "ArrowRight") go(active - 1);
            }}
          >
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`اسلاید ${i + 1}`}
                className={"kprc-hero-dot" + (i === active ? " active" : "")}
                onClick={() => go(i)}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
