"use client";

import { useRouter } from "next/navigation";

/** Reference ArticleView `.back` button: returns to the previous page. */
export function BackButton({ label = "بازگشت" }: { label?: string }) {
  const router = useRouter();
  return (
    <div className="back">
      <a
        href="#"
        onClick={(event) => {
          event.preventDefault();
          if (window.history.length > 1) router.back();
          else router.push("/events");
        }}
      >
        {label}
      </a>
    </div>
  );
}
