import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { Icon } from "@/components/Icon";
import { RichText } from "@/components/RichText";
import { BackButton } from "@/components/BackButton";
import { asset } from "@/lib/assets";
import { getEvent, getEvents, getPageHeaders } from "@/lib/api";
import { parseEditorContent } from "@/lib/api";
import {
  formatJalaliFull,
  formatJalaliNumeric,
  JALALI_MONTHS,
  jalaliMonthKey,
} from "@/lib/jalali";

export const dynamic = "force-dynamic";

function contentImages(content: string | null | undefined): string[] {
  const parsed = parseEditorContent(content);
  if (!parsed) return [];
  const urls: string[] = [];
  for (const block of parsed.blocks) {
    if (block.type === "image") {
      const url = (block.data as { file?: { url?: string } })?.file?.url;
      // data: URLs are already rendered inline by RichText; the gallery
      // section only collects standalone (http) photos.
      if (url && !url.startsWith("data:")) urls.push(url);
    }
  }
  return urls;
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [event, all, headers] = await Promise.all([
    getEvent(id),
    getEvents(),
    getPageHeaders(),
  ]);
  if (!event) notFound();
  const h = headers.events;
  const bgUrl = h.image ? asset(h.image) : "";

  // related: same category as current (null matches null), excluding self,
  // newest first — up to 4 to fill the reference dg-imagebox row.
  const related = all
    .filter(
      (item) =>
        item.id !== event.id &&
        item.eventCategoryId === event.eventCategoryId,
    )
    .slice(0, 4);
  // fallback so the row is never empty: most recent other events
  const relatedFinal = related.length > 0
    ? related
    : all.filter((item) => item.id !== event.id).slice(0, 4);

  const images = contentImages(event.content);

  // month archive (sidebar), newest month first
  const months = new Map<string, number>();
  for (const item of all) {
    const key = jalaliMonthKey(item.createdAt);
    if (key) months.set(key, (months.get(key) ?? 0) + 1);
  }
  const archive = [...months.entries()].sort((a, b) =>
    b[0].localeCompare(a[0]),
  );

  return (
    <PageShell stretch wrapperClass="w-full flex flex-col items-stretch">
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
                    {h.en || "KPRC NEWSROOM · REPORT"}
                  </span>
                  <h2 className="main-title bold mt-2">
                    {h.title || "رویدادهای پتروپالایش کنگان"}
                  </h2>
                  <nav
                    className="pagetitle-breadcrumbs-box"
                    aria-label="مسیر صفحه"
                  >
                    <ul>
                      <li>
                        <Link href="/">خانه</Link>
                      </li>
                      <li>
                        <Link href="/events">رسانه</Link>
                      </li>
                      <li>
                        <Link href="/events" aria-current="page">
                          رویدادها
                        </Link>
                      </li>
                    </ul>
                  </nav>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="kprc-evd-shell">
        <div className="kprc-evd-layout">
          <div className="kprc-evd-main">
            {/* Editorial Article Sheet */}
            <article className="kprc-evd-article">
              <header className="kprc-evd-head">
                <div className="kprc-evd-meta">
                  <span className="kprc-cert-index">EVENT REPORT</span>
                  <span className="kprc-cert-rule" aria-hidden="true" />
                  <span className="kprc-evd-pill">
                    <Icon name="calendar" />
                    {formatJalaliFull(event.createdAt)}
                  </span>
                  {typeof event.viewsCount === "number" ? (
                    <span className="kprc-evd-pill">
                      <Icon name="eye" />
                      {event.viewsCount} بازدید
                    </span>
                  ) : null}
                </div>

                <h1 className="kprc-evd-title">{event.title}</h1>

                {event.description ? (
                  <p className="kprc-evd-lead">{event.description}</p>
                ) : null}
              </header>

              <div className="kprc-evd-cover">
                <div className="kprc-evd-cover-frame">
                  <img src={asset(event.image)} alt={event.title} />
                </div>
              </div>

              {event.content ? (
                <div className="kprc-evd-prose">
                  <RichText content={event.content} />
                </div>
              ) : null}

              <footer className="kprc-evd-foot">
                <BackButton label="بازگشت" />
                <Link href="/events" className="kprc-evd-all-link">
                  مشاهده همه رویدادها
                  <Icon name="arrowLeft" className="w-4 h-4" />
                </Link>
              </footer>
            </article>

            {/* Standalone Photo Gallery */}
            {images.length > 0 ? (
              <section className="kprc-evd-gallery" aria-label="تصاویر رویداد">
                <div className="kprc-intro-sec-head">
                  <span className="kprc-title-en" lang="en">PHOTO GALLERY</span>
                  <h2 className="kprc-intro-sec-title">تصاویر رویداد</h2>
                </div>
                <div className="kprc-evd-gallery-grid">
                  {images.map((url, index) => (
                    <a
                      key={index}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="kprc-evd-gallery-item"
                    >
                      <img
                        src={url}
                        alt={`تصویر ${index + 1} — ${event.title}`}
                        loading="lazy"
                      />
                    </a>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Related Events */}
            {relatedFinal.length > 0 ? (
              <section className="kprc-evd-related" aria-label="رویدادهای مرتبط">
                <div className="kprc-intro-sec-head">
                  <span className="kprc-title-en" lang="en">RELATED STORIES</span>
                  <h2 className="kprc-intro-sec-title">سایر رویدادها و اخبار مرتبط</h2>
                </div>
                <div className="kprc-evd-related-grid">
                  {relatedFinal.map((item) => (
                    <Link
                      key={item.id}
                      href={`/events/${item.id}`}
                      className="kprc-ev-card"
                    >
                      <div className="kprc-ev-card-media">
                        <img
                          src={asset(item.image)}
                          alt={item.title}
                          loading="lazy"
                        />
                        <span className="kprc-ev-card-date-pill">
                          <Icon name="calendar" />
                          {formatJalaliNumeric(item.createdAt)}
                        </span>
                      </div>
                      <div className="kprc-ev-card-body">
                        <h3 className="kprc-ev-card-title">{item.title}</h3>
                        <div className="kprc-ev-card-foot">
                          <span className="kprc-evd-views">
                            <Icon name="eye" />
                            {item.viewsCount ?? 0}
                          </span>
                          <span className="kprc-ev-card-arrow" aria-hidden="true">
                            <Icon name="arrowLeft" className="w-4 h-4" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}
          </div>

          {/* Sticky Monthly Archive Sidebar */}
          <aside className="kprc-evd-sidebar" aria-label="آرشیو ماهانه اخبار">
            <div>
              <span className="kprc-title-en" lang="en">MONTHLY ARCHIVE</span>
              <h3>آرشیو اخبار</h3>
            </div>
            <ul className="kprc-evd-archive-list">
              {archive.map(([key, count]) => {
                const [y, m] = key.split("-");
                return (
                  <li key={key}>
                    <Link
                      href={`/events?month=${key}`}
                      className="kprc-evd-archive-link"
                    >
                      <span>
                        {JALALI_MONTHS[parseInt(m, 10) - 1]} {y}
                      </span>
                      <span className="kprc-evd-archive-count">{count}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
      </div>
    </PageShell>
  );
}
