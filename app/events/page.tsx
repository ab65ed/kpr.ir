import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { Icon } from "@/components/Icon";
import { asset } from "@/lib/assets";
import { getEvents, getPageHeaders } from "@/lib/api";
import { formatJalaliFull, JALALI_MONTHS, jalaliMonthKey } from "@/lib/jalali";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

function formatMonthLabel(key: string) {
  const [y, m] = key.split("-");
  const idx = parseInt(m, 10) - 1;
  return JALALI_MONTHS[idx] ? `${JALALI_MONTHS[idx]} ${y}` : key;
}

function PageTitle({
  current,
  en,
  title,
  subtitle,
  image,
}: {
  current: string;
  en: string;
  title: string;
  subtitle: string;
  image?: string;
}) {
  const bgUrl = image ? asset(image) : "";
  return (
    <div
      className="page-title-bg"
      style={
        bgUrl
          ? ({ "--page-title-img": `url("${bgUrl}")` } as React.CSSProperties)
          : undefined
      }
    >
      <div id="page-title" className="page-title dark medium">
        <div className="container page-title-container page-title-column-center">
          <div className="center">
            <div className="center-v">
              <div className="title-area">
                <span className="kprc-title-en kprc-title-en--light kprc-title-en--center" lang="en">
                  {en}
                </span>
                <h1 className="main-title bold mt-2">{title}</h1>
                <p className="kprc-ev-hero-sub">{subtitle}</p>
                <nav className="pagetitle-breadcrumbs-box" aria-label="مسیر صفحه">
                  <ul>
                    <li>
                      <Link href="/">خانه</Link>
                    </li>
                    <li>
                      <Link href="/events">رسانه</Link>
                    </li>
                    <li aria-current="page">{current}</li>
                  </ul>
                </nav>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; month?: string }>;
}) {
  const params = await searchParams;
  const [events, headers] = await Promise.all([getEvents(), getPageHeaders()]);
  const h = headers.events;

  // Extract distinct recent Jalali months for 1-click editorial filtering
  const distinctMonths: string[] = [];
  for (const ev of events) {
    const key = jalaliMonthKey(ev.createdAt);
    if (key && !distinctMonths.includes(key)) {
      distinctMonths.push(key);
      if (distinctMonths.length >= 6) break;
    }
  }

  // Month archive filter, e.g. ?month=1404-11 (Jalali year-month)
  const monthKey = (params.month ?? "").trim();
  const filtered = monthKey
    ? events.filter((event) => jalaliMonthKey(event.createdAt) === monthKey)
    : events;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(
    totalPages,
    Math.max(1, parseInt(params.page ?? "1", 10) || 1),
  );
  const items = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const hrefOf = (targetPage?: number, targetMonth: string | null = monthKey || null) => {
    const p = new URLSearchParams();
    if (targetMonth) p.set("month", targetMonth);
    if (targetPage && targetPage !== 1) p.set("page", String(targetPage));
    const s = p.toString();
    return s ? `/events?${s}` : "/events";
  };

  const monthName = monthKey ? formatMonthLabel(monthKey) : null;

  // Featured lead story on page 1 when unfiltered and at least 2 stories exist
  const showLead = page === 1 && !monthKey && items.length > 1;
  const leadEvent = showLead ? items[0] : null;
  const gridItems = showLead ? items.slice(1) : items;

  // Page window around current page, max 7 visible
  const windowSize = Math.min(7, totalPages);
  let start = Math.max(1, page - Math.floor(windowSize / 2));
  const end = Math.min(totalPages, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);
  const pages: number[] = [];
  for (let p = start; p <= end; p += 1) pages.push(p);

  return (
    <PageShell stretch wrapperClass="w-full flex flex-col items-stretch">
      <PageTitle
        current={monthName ?? "رویدادها"}
        en={h.en || "KPRC NEWSROOM & EVENTS"}
        title={h.title}
        subtitle={h.subtitle || ""}
        image={h.image}
      />

      <div className="kprc-ev-shell">
        <div className="kprc-ev-toolbar">
          <div className="kprc-ev-count">
            <Icon name="calendar" className="w-4 h-4 text-primary-200" />
            <span>
              <strong>{filtered.length}</strong>{" "}
              {monthName ? `رویداد در ${monthName}` : "رویداد ثبت‌شده"}
            </span>
          </div>

          <nav className="kprc-ev-months" aria-label="فیلتر بر اساس ماه">
            <Link
              href={hrefOf(1, null)}
              className={`kprc-ev-chip${!monthKey ? " is-active" : ""}`}
            >
              همه رویدادها
            </Link>
            {distinctMonths.map((mk) => (
              <Link
                key={mk}
                href={hrefOf(1, mk)}
                className={`kprc-ev-chip${monthKey === mk ? " is-active" : ""}`}
              >
                {formatMonthLabel(mk)}
              </Link>
            ))}
          </nav>
        </div>

        {items.length === 0 ? (
          <div className="kprc-ev-empty">
            رویدادی در این بازه ثبت نشده است.{" "}
            <Link href="/events" className="font-bold text-primary-200 underline">
              مشاهده همه رویدادها
            </Link>
          </div>
        ) : (
          <>
            {leadEvent ? (
              <Link href={`/events/${leadEvent.id}`} className="kprc-ev-lead">
                <div className="kprc-ev-lead-media">
                  <span className="kprc-ev-lead-badge">
                    <i aria-hidden="true" />
                    تازه‌ترین رویداد
                  </span>
                  <img
                    src={asset(leadEvent.image)}
                    alt={leadEvent.title}
                  />
                </div>
                <div className="kprc-ev-lead-body">
                  <div className="kprc-cert-meta">
                    <span className="kprc-cert-index">LATEST</span>
                    <span className="kprc-cert-rule" aria-hidden="true" />
                    <span className="kprc-ev-date">
                      <Icon name="calendar" />
                      {formatJalaliFull(leadEvent.createdAt)}
                    </span>
                  </div>
                  <h2 className="kprc-ev-lead-title">{leadEvent.title}</h2>
                  {leadEvent.description ? (
                    <p className="kprc-ev-lead-summary">{leadEvent.description}</p>
                  ) : null}
                  <span className="kprc-ev-readmore">
                    مطالعه کامل رویداد
                    <Icon name="arrowLeft" className="w-4 h-4" />
                  </span>
                </div>
              </Link>
            ) : null}

            <div className="kprc-ev-grid">
              {gridItems.map((event) => (
                <Link
                  href={`/events/${event.id}`}
                  className="kprc-ev-card"
                  key={event.id}
                >
                  <div className="kprc-ev-card-media">
                    <img
                      src={asset(event.image)}
                      alt={event.title}
                      loading="lazy"
                    />
                    <span className="kprc-ev-card-date-pill">
                      <Icon name="calendar" />
                      {formatJalaliFull(event.createdAt)}
                    </span>
                  </div>

                  <div className="kprc-ev-card-body">
                    <h3 className="kprc-ev-card-title">{event.title}</h3>
                    {event.description ? (
                      <p className="kprc-ev-card-summary">{event.description}</p>
                    ) : null}
                    <div className="kprc-ev-card-foot">
                      <span>مشاهده جزئیات</span>
                      <span className="kprc-ev-card-arrow" aria-hidden="true">
                        <Icon name="arrowLeft" className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}

        {totalPages > 1 ? (
          <nav className="kprc-ev-pagination" aria-label="صفحه‌بندی رویدادها">
            <span className="kprc-cert-counter">
              <strong>{String(page).padStart(2, "0")}</strong>
              <span>/ {String(totalPages).padStart(2, "0")}</span>
            </span>

            <div className="kprc-ev-pages">
              <Link
                href={hrefOf(Math.max(1, page - 1))}
                aria-disabled={page <= 1}
                className={`kprc-ev-page-btn${page <= 1 ? " is-disabled" : ""}`}
              >
                <Icon name="chevronRight" className="w-4 h-4" />
                قبلی
              </Link>

              {pages.map((p) => (
                <Link
                  key={p}
                  href={hrefOf(p)}
                  aria-current={p === page ? "page" : undefined}
                  className={`kprc-ev-page-btn${p === page ? " is-current" : ""}`}
                >
                  {p}
                </Link>
              ))}

              <Link
                href={hrefOf(Math.min(totalPages, page + 1))}
                aria-disabled={page >= totalPages}
                className={`kprc-ev-page-btn${page >= totalPages ? " is-disabled" : ""}`}
              >
                بعدی
                <Icon name="chevronLeft" className="w-4 h-4" />
              </Link>
            </div>
          </nav>
        ) : null}
      </div>
    </PageShell>
  );
}
