"use client";

import { useEffect, useState } from "react";
import { Icon } from "./Icon";

/** Floating back-to-top button (reference homepage bottom-left circle). */
export function BackTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!show) return null;

  return (
    <button
      type="button"
      aria-label="بازگشت به بالای صفحه"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="kprc-backtop"
    >
      <Icon name="chevronUp" className="icon text-2xl" />
    </button>
  );
}
