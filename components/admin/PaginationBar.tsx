"use client";

import { faNum } from "./types";

export function PaginationBar({
  total,
  offset,
  limit,
  onChangeOffset,
  unitLabel = "مورد",
}: {
  total: number;
  offset: number;
  limit: number;
  onChangeOffset: (nextOffset: number) => void;
  unitLabel?: string;
}) {
  if (total <= limit) return null;

  const from = Math.min(offset + 1, total);
  const to = Math.min(offset + limit, total);
  const hasPrev = offset > 0;
  const hasNext = offset + limit < total;

  return (
    <div
      className="kprc-adm-card-head"
      style={{ borderTop: "1px solid var(--adm-line, #e2e8e4)", borderBottom: "none" }}
    >
      <span className="kprc-adm-count-meta">
        نمایش {faNum(from)}–{faNum(to)} از {faNum(total)} {unitLabel}
      </span>
      <div className="kprc-adm-row-acts">
        <button
          type="button"
          className="kprc-adm-act-btn"
          disabled={!hasPrev}
          onClick={() => onChangeOffset(Math.max(0, offset - limit))}
        >
          قبلی
        </button>
        <button
          type="button"
          className="kprc-adm-act-btn"
          disabled={!hasNext}
          onClick={() => onChangeOffset(offset + limit)}
        >
          بعدی
        </button>
      </div>
    </div>
  );
}
