"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Auction, AuctionType } from "@/lib/types";
import { SectionTitle } from "./SectionTitle";
import { Icon } from "./Icon";
import { RichText } from "./RichText";
import { formatJalali } from "@/lib/jalali";

const STATUS_LABELS: Record<string, string> = {
  INPROGRESS: "در حال انجام",
  RENEWED: "تجدید شده",
  CANCELLED: "باطل شده",
};

const STATUS_BADGE: Record<string, string> = {
  INPROGRESS: "kprc-badge kprc-badge--active",
  RENEWED: "kprc-badge kprc-badge--renewed",
  CANCELLED: "kprc-badge kprc-badge--cancelled",
};

const UNIT_LABELS: Record<string, string> = {
  LEGAL: "امور حقوقی و پیمان‌ها",
  LOGISTICS: "تدارکات",
};

/**
 * Calm Swiss enterprise procurement board for /auction.
 * Clicking a row opens /auction/[id]; clicking the subject button opens the rich-text preview modal.
 */
export function AuctionBoard({
  auctions,
  sectionTitle,
}: {
  auctions: Auction[];
  sectionTitle?: string;
}) {
  const [type, setType] = useState<AuctionType>("TENDER");
  const [selected, setSelected] = useState<Auction | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected]);

  const tenderCount = auctions.filter((a) => a.type === "TENDER").length;
  const auctionCount = auctions.filter((a) => a.type === "AUCTION").length;

  const tabs = [
    { label: "مناقصات", key: "TENDER" as const, count: tenderCount },
    { label: "مزایدات", key: "AUCTION" as const, count: auctionCount },
  ];

  const rows = auctions.filter((item) => item.type === type);
  const typeLabel = type === "TENDER" ? "مناقصه" : "مزایده";
  const date = (value: string | null) => (value ? formatJalali(value) : "—");

  return (
    <div className="kprc-port-shell kprc-rv">
      <SectionTitle>{sectionTitle || "فهرست رسمی مناقصات و مزایدات"}</SectionTitle>

      <div className="kprc-auc-toolbar">
        <div
          className="inline-flex gap-1 kprc-tab-bar"
          role="tablist"
          aria-label="نوع آگهی"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              setType((prev) => (prev === "TENDER" ? "AUCTION" : "TENDER"));
            }
          }}
        >
          {tabs.map((tab) => {
            const active = type === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                className={`kprc-auc-tab${active ? " kprc-auc-tab--active" : ""}`}
                onClick={() => setType(tab.key)}
              >
                <span>{tab.label}</span>
                <span className="kprc-auc-tab-count">
                  {tab.count.toLocaleString("fa-IR")}
                </span>
              </button>
            );
          })}
        </div>

        <span className="kprc-auc-summary">
          نمایش {rows.length.toLocaleString("fa-IR")} آگهی {typeLabel}
        </span>
      </div>

      <div className="kprc-port-card kprc-auc-desktop-wrap">
        <div className="kprc-auc-table-scroll">
          <table className="kprc-auc-table" dir="rtl">
            <thead>
              <tr>
                <th>نوع</th>
                <th>وضعیت</th>
                <th>موضوع آگهی</th>
                <th>شماره</th>
                <th>آگهی نوبت اول</th>
                <th>آگهی نوبت دوم</th>
                <th>پایان فروش اسناد</th>
                <th>مهلت پیشنهاد</th>
                <th>واحد مربوطه</th>
                <th>اسناد</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 kprc-text-muted font-bold">
                    در حال حاضر آگهی {typeLabel} فعالی ثبت نشده است.
                  </td>
                </tr>
              ) : (
                rows.map((item) => (
                  <tr
                    key={item.id}
                    className="cursor-pointer"
                    onClick={() => router.push(`/auction/${item.id}`)}
                  >
                    <td className="font-bold text-primary-500">{typeLabel}</td>
                    <td>
                      <span
                        className={
                          STATUS_BADGE[item.status] ??
                          "kprc-badge kprc-badge--cancelled"
                        }
                      >
                        {STATUS_LABELS[item.status] ?? item.status}
                      </span>
                    </td>
                    <td className="max-w-74">
                      <button
                        type="button"
                        className="kprc-auc-subject-btn"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelected(item);
                        }}
                      >
                        {item.subject}
                      </button>
                    </td>
                    <td className="font-extrabold text-black-500" dir="ltr">
                      {item.number}
                    </td>
                    <td>{date(item.firstAd)}</td>
                    <td>{date(item.secondAd)}</td>
                    <td>{date(item.docsSaleEnd)}</td>
                    <td>{date(item.offerDue)}</td>
                    <td className="whitespace-nowrap">
                      {UNIT_LABELS[item.unit] || "—"}
                    </td>
                    <td>
                      {item.file ? (
                        <a
                          href={item.file}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="kprc-auc-dl-link"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <Icon name="download" className="w-4 h-4" />
                          <span>دانلود فرم</span>
                        </a>
                      ) : (
                        <span className="kprc-text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="kprc-auc-mobile-list" dir="rtl">
        {rows.length === 0 ? (
          <div className="kprc-port-card p-8 text-center kprc-text-muted font-bold">
            در حال حاضر آگهی {typeLabel} فعالی ثبت نشده است.
          </div>
        ) : (
          rows.map((item) => (
            <article
              key={`${item.id}-card`}
              className="kprc-port-card kprc-auc-mcard"
              onClick={() => router.push(`/auction/${item.id}`)}
            >
              <div className="kprc-auc-mcard-head">
                <span
                  className={
                    STATUS_BADGE[item.status] ??
                    "kprc-badge kprc-badge--cancelled"
                  }
                >
                  {STATUS_LABELS[item.status] ?? item.status}
                </span>
                <span className="kprc-auc-mcard-num" dir="ltr">
                  {item.number}
                </span>
              </div>

              <button
                type="button"
                className="kprc-auc-subject-btn text-start"
                onClick={(event) => {
                  event.stopPropagation();
                  setSelected(item);
                }}
              >
                {item.subject}
              </button>

              <dl className="kprc-auc-mcard-meta">
                <div>
                  <dt>نوع آگهی</dt>
                  <dd>{typeLabel}</dd>
                </div>
                <div>
                  <dt>واحد مربوطه</dt>
                  <dd>{UNIT_LABELS[item.unit] || "—"}</dd>
                </div>
                <div>
                  <dt>پایان فروش اسناد</dt>
                  <dd>{date(item.docsSaleEnd)}</dd>
                </div>
                <div>
                  <dt>مهلت پیشنهاد</dt>
                  <dd>{date(item.offerDue)}</dd>
                </div>
              </dl>

              <div className="kprc-auc-mcard-actions">
                <button
                  type="button"
                  className="kprc-btn-primary flex-1"
                  onClick={(event) => {
                    event.stopPropagation();
                    router.push(`/auction/${item.id}`);
                  }}
                >
                  مشاهده جزئیات
                </button>
                {item.file ? (
                  <a
                    href={item.file}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="kprc-job-cta"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Icon name="download" className="w-4 h-4" />
                    <span>فرم</span>
                  </a>
                ) : null}
              </div>
            </article>
          ))
        )}
      </div>

      {selected ? (
        <div
          className="flex justify-center items-center fixed inset-0 kprc-modal-backdrop p-4"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selected.subject}
            className="kprc-modal-card kprc-csr-panel-anim"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="kprc-auc-panel-head">
              <h3 className="font-extrabold text-base m-0">{selected.subject}</h3>
              <button
                type="button"
                aria-label="بستن پنجره"
                onClick={() => setSelected(null)}
                className="kprc-touch-target flex items-center justify-center bg-transparent border-0 text-white cursor-pointer"
              >
                <Icon name="closeCircle" className="w-6 h-6" />
              </button>
            </div>
            {selected.content ? (
              <div className="p-6 overflow-y-auto text-start text-black-500 leading-8">
                <RichText content={selected.content} />
              </div>
            ) : (
              <p className="p-6 kprc-text-muted text-sm m-0">
                توضیحات تکمیلی برای این آگهی ثبت نشده است.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
