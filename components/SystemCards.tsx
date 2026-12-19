import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

export type SystemCardItem = {
  id: string;
  name: string;
  desc: string;
  href: string;
  external?: boolean;
  iconKey: string;
};

const ICON_MAP: Record<string, ReactNode> = {
  rahkaran: (
    <>
      <path d="M9 18h6" />
      <path d="M10 22h4" />
      <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
    </>
  ),
  chargoon: (
    <>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  food: (
    <>
      <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
      <path d="M7 2v20" />
      <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
    </>
  ),
  attendance: (
    <>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </>
  ),
  portal: (
    <>
      <path d="m7.5 4.27 9 5.15" />
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </>
  ),
};

export function SystemCards({ systems }: { systems: SystemCardItem[] }) {
  return (
    <div className="eager-sys-list" role="list" aria-label="سامانه‌های پتروپالایش کنگان">
      {systems.map((s, i) => {
        const inner = (
          <>
            <span className="eager-sys-text">
              <span className="eager-sys-name">{s.name}</span>
              <span className="eager-sys-desc">{s.desc}</span>
            </span>
            <svg
              className="eager-sys-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {ICON_MAP[s.iconKey] ?? ICON_MAP.portal}
            </svg>
          </>
        );
        return s.external ? (
          <a
            key={s.id}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            className="eager-sys-row rv-right"
            role="listitem"
            data-rv=""
            style={{ "--rvd": `${i * 90}ms` } as CSSProperties}
          >
            {inner}
          </a>
        ) : (
          <Link
            key={s.id}
            href={s.href}
            className="eager-sys-row rv-right"
            role="listitem"
            data-rv=""
            style={{ "--rvd": `${i * 90}ms` } as CSSProperties}
          >
            {inner}
          </Link>
        );
      })}
    </div>
  );
}
