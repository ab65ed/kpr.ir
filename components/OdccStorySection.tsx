"use client";

import { useEffect, useRef } from "react";

/**
 * Faithful reverse-engineered port of the odcc.ir "پتروپالایش کنگان به روایت اعداد"
 * section (REA evidence, 2026-11-30): radial tree + 8 statistic branches,
 * with the reference's EXACT scroll-driven counter/reveal algorithm
 * (vanilla rAF + CSS custom properties — no GSAP/anime dependency).
 * RTL/Persian portal copy; reference icon assets kept so UI/UX and scroll animation stay identical.
 */
export type StoryBranchItem = { id: string; num: number; label: string; icon: string };

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);
const lerpProgress = (progress: number, start: number, end: number) =>
  clamp((progress - start) / (end - start), 0, 1);
const easeOutCubic = (value: number) => 1 - Math.pow(1 - value, 3);
const formatNumber = (value: number) => Math.round(value).toLocaleString("en-US");

export function OdccStorySection({ branches: items }: { branches: StoryBranchItem[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const branchRefs = useRef<(HTMLDivElement | null)[]>([]);
  const countRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const section = sectionRef.current;
    const branches = branchRefs.current.filter(Boolean) as HTMLDivElement[];
    const counters = countRefs.current;
    if (!section || branches.length === 0) return;

    // reduced motion: show the finished state immediately
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      section.style.setProperty("--story-intro", "1");
      section.style.setProperty("--story-progress", "1");
      branches.forEach((branch, index) => {
        branch.style.setProperty("--p", "1");
        const counter = counters[index];
        if (counter) counter.textContent = formatNumber(Number(counter.dataset.num || 0));
      });
      return;
    }

    let targetProgress = 0;
    let currentProgress = 0;
    let rafId: number | null = null;

    function getTargetProgress() {
      const rect = section!.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const isMobileStory = window.innerWidth < 992;
      const startTop = isMobileStory ? vh * 0.38 : vh * 0.7;
      const endTop = isMobileStory
        ? vh * 0.18 - rect.height * 0.35
        : vh * 0.5 - rect.height * 0.5;
      return clamp((startTop - rect.top) / (startTop - endTop), 0, 1);
    }

    function render(progress: number) {
      const intro = easeOutCubic(lerpProgress(progress, 0, 0.16));
      section!.style.setProperty("--story-intro", intro.toFixed(4));
      section!.style.setProperty(
        "--story-progress",
        easeOutCubic(lerpProgress(progress, 0.12, 0.96)).toFixed(4),
      );

      branches.forEach((branch, index) => {
        const count = branches.length;
        const step = 0.8 / count;
        const branchStart = 0.16 + index * step;
        const branchEnd = branchStart + step * 1.4;
        const branchProgress = easeOutCubic(
          lerpProgress(progress, branchStart, branchEnd),
        );
        branch.style.setProperty("--p", branchProgress.toFixed(4));
        const counter = counters[index];
        if (counter) {
          counter.textContent = formatNumber(
            Number(counter.dataset.num || 0) * branchProgress,
          );
        }
      });
    }

    function animate() {
      const smoothness = 0.085;
      currentProgress += (targetProgress - currentProgress) * smoothness;
      if (Math.abs(targetProgress - currentProgress) < 0.0008) {
        currentProgress = targetProgress;
      }
      render(currentProgress);
      if (currentProgress !== targetProgress) {
        rafId = requestAnimationFrame(animate);
      } else {
        rafId = null;
      }
    }

    function requestUpdate() {
      targetProgress = getTargetProgress();
      if (!rafId) rafId = requestAnimationFrame(animate);
    }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    window.addEventListener("load", requestUpdate);
    requestUpdate();

    return () => {
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      window.removeEventListener("load", requestUpdate);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      id="odcc-story"
      ref={sectionRef}
      className="home_Story_Wrapper"
      aria-label="پتروپالایش کنگان به روایت اعداد"
    >
      <div className="container">
        <div className="home_Story_Head">
          <h2 className="odcc-story-title">پتروپالایش کنگان به روایت اعداد</h2>
          <p className="odcc-story-sub">
            پورتال داخلی در یک نگاه: سامانهها، خدمات، رویدادها و دادههای سازمانی
          </p>
        </div>

        <div className="home_Story_Main">
          <div className="home_Story_Tree">
            {/* client: EXACTLY the same mark as the site header — reuse
                the very same asset file (471x471), no redraw */}
            <img
              alt="لوگوی پتروپالایش کنگان"
              src="/images/logo.png"
            />
            {/* round 11f: hollow thick caption sitting directly under
                the mark, INSIDE the concentric rings; flag-wave driven
                from the right edge by CSS */}
            <p className="odcc-holding-line">هلدینگ پتروپالایش کنگان</p>
          </div>
          {items.map((branch, index) => (
            <div
              key={branch.id}
              className="home_Story_Branch"
              ref={(el) => {
                branchRefs.current[index] = el;
              }}
            >
              <div className="home_Story_Branch_Icon">
                <img
                  alt=""
                  src={`/images/odcc-story/${branch.icon}`}
                  className="odcc-branch-icon"
                />
              </div>
              <div className="home_Story_Branch_Text">
                <div
                  className="home_Story_Branch_Count"
                  data-num={branch.num}
                  ref={(el) => {
                    countRefs.current[index] = el;
                  }}
                >
                  0
                </div>
                <p className="odcc-branch-label">{branch.label}</p>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
