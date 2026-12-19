"use client";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

/**
 * Scroll-reveal wrapper for #row-eager: adds `.in-view` once visible.
 * Reduced-motion reveals immediately without transform.
 */
export function EagerReveal({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.add("in-view");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          root.classList.add("in-view");
          io.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  return (
    <div className={"eager-reveal " + className} ref={ref}>
      {children}
    </div>
  );
}
