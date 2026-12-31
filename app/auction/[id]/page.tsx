import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { SectionTitle } from "@/components/SectionTitle";
import { Icon } from "@/components/Icon";
import { RichText } from "@/components/RichText";
import { AuctionBidForm } from "@/components/AuctionBidForm";
import { getAuction, getPageHeaders } from "@/lib/api";
import { asset } from "@/lib/assets";
import { formatJalali } from "@/lib/jalali";
import { AUCTION_TYPE_LABELS } from "@/lib/types";

export const dynamic = "force-dynamic";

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

export default async function AuctionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [auction, headers] = await Promise.all([
    getAuction(id),
    getPageHeaders(),
  ]);

  if (!auction) notFound();

  const h = headers.auction;
  const typeLabel = AUCTION_TYPE_LABELS[auction.type] ?? "مناقصه";

  const infoRows = [
    { label: "موضوع آگهی", value: auction.subject },
    { label: "شماره آگهی", value: auction.number, ltr: true },
    {
      label: "تاریخ درج آگهی نوبت اول",
      value: auction.firstAd ? formatJalali(auction.firstAd) : "—",
    },
    {
      label: "تاریخ درج آگهی نوبت دوم",
      value: auction.secondAd ? formatJalali(auction.secondAd) : "—",
    },
    {
      label: "تاریخ اتمام فروش اسناد",
      value: auction.docsSaleEnd ? formatJalali(auction.docsSaleEnd) : "—",
    },
    {
      label: "مهلت تسلیم پیشنهاد مالی",
      value: auction.offerDue ? formatJalali(auction.offerDue) : "—",
    },
    { label: "واحد مربوطه", value: UNIT_LABELS[auction.unit] ?? "—" },
  ];

  const docRows = [
    { label: "فایل آگهی روزنامه نوبت اول", href: auction.firstAdFile },
    { label: "فایل آگهی روزنامه نوبت دوم", href: auction.secondAdFile },
  ];

  return (
    <PageShell
      stretch
      minH
      breadcrumbs={["مناقصات و مزایدات", `${typeLabel} شماره ${auction.number}`]}
    >
      <PageHero
        image={h.image || "/images/phases.png"}
        title={`آگهی ${typeLabel} شماره ${auction.number}`}
        subtitle={auction.subject}
        en={h.en || "Procurement Details"}
      />

      <div className="kprc-port-shell">
        {auction.content ? (
          <article className="kprc-port-card kprc-rv">
            <div className="kprc-ph-body">
              <div className="kprc-cert-meta">
                <span className="kprc-cert-index">NOTICE DETAILS</span>
                <span className="kprc-cert-rule" aria-hidden="true" />
              </div>
              <div className="text-start text-black-500 leading-8">
                <RichText content={auction.content} />
              </div>
            </div>
          </article>
        ) : null}

        <div
          className={`grid gap-6 items-start kprc-rv ${
            auction.file ? "grid-cols-2 <md:grid-cols-1" : "grid-cols-1"
          }`}
        >
          <article className="kprc-port-card">
            <div className="kprc-auc-panel-head">
              <span>اطلاعات تکمیلی آگهی</span>
              <span
                className={
                  STATUS_BADGE[auction.status] ??
                  "kprc-badge kprc-badge--cancelled"
                }
                style={{ backgroundColor: "rgba(255,255,255,0.14)", color: "#ffffff", borderColor: "rgba(110,231,183,0.35)" }}
              >
                {STATUS_LABELS[auction.status] ?? auction.status}
              </span>
            </div>
            <div className="px-6 py-2 flex flex-col">
              {infoRows.map((row) => (
                <div
                  key={row.label}
                  className="kprc-table-row flex items-center justify-between gap-4 py-3.5"
                >
                  <span className="text-sm kprc-text-muted font-bold">
                    {row.label}
                  </span>
                  <span
                    className="text-sm font-extrabold text-black-500 text-end"
                    dir={row.ltr ? "ltr" : undefined}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </article>

          {auction.file ? (
            <div className="kprc-port-card p-4">
              <img
                alt={auction.subject}
                className="rounded-xl object-contain max-h-140 w-full"
                loading="lazy"
                src={asset(auction.file)}
              />
            </div>
          ) : null}
        </div>

        <article className="kprc-port-card kprc-rv">
          <div className="kprc-auc-panel-head">
            <span>اسناد و آگهی‌های روزنامه</span>
          </div>
          <div className="px-6 py-2 flex flex-col">
            {docRows.map((row) => (
              <div
                key={row.label}
                className="kprc-table-row flex items-center justify-between gap-4 py-4"
              >
                <span className="text-sm kprc-text-muted font-bold">
                  {row.label}
                </span>
                {row.href ? (
                  <a
                    href={row.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="kprc-auc-dl-link"
                  >
                    <Icon name="download" className="w-4 h-4" />
                    <span>مشاهده و دانلود</span>
                  </a>
                ) : (
                  <span className="text-xs kprc-text-muted font-bold">
                    ثبت نشده
                  </span>
                )}
              </div>
            ))}
          </div>
        </article>

        <section className="flex flex-col gap-6 kprc-rv" aria-label="فرم ارسال اطلاعات شرکت‌کننده">
          <SectionTitle>فرم ارسال اطلاعات شرکت‌کننده</SectionTitle>
          <AuctionBidForm
            auctionId={auction.id}
            auctionNumber={auction.number}
            auctionSubject={auction.subject}
          />
        </section>
      </div>
    </PageShell>
  );
}
