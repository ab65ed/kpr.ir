"use client";

import { useEffect, useRef, useState } from "react";

export type ToastTone = "success" | "error";

/**
 * Minimal re-creation of the Nuxt UI toasts the forms trigger. The original
 * shows a fixed corner notification that fades out after a few seconds.
 */
export function Toast({
  message,
  tone,
}: {
  message: string;
  tone: ToastTone;
}) {
  const [visible, setVisible] = useState(true);
  const [opacity, setOpacity] = useState(1);

  useEffect(() => {
    const hide = setTimeout(() => setOpacity(0), 3500);
    const remove = setTimeout(() => setVisible(false), 4000);
    return () => {
      clearTimeout(hide);
      clearTimeout(remove);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 max-w-90 rounded-lg px-4 py-3 text-sm text-white shadow-2xl transition-opacity duration-500 ${
        tone === "success" ? "bg-primary-500" : "bg-red-600"
      }`}
      style={{ opacity }}
      role="status"
    >
      {message}
    </div>
  );
}

/** State helper shared by every form so a toast shows once per (re)trigger. */
export function useToast() {
  const [toast, setToast] = useState<{
    message: string;
    tone: ToastTone;
    key: number;
  } | null>(null);
  const counter = useRef(0);

  const show = (message: string, tone: ToastTone) => {
    counter.current += 1;
    setToast({ message, tone, key: counter.current });
  };

  const node = toast ? (
    <Toast key={toast.key} message={toast.message} tone={toast.tone} />
  ) : null;

  return { show, node };
}
