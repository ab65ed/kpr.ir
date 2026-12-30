import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { HeroSlider } from "@/components/HeroSlider";
import ScalesWithImageDemo from "@/components/scales-with-image-demo";
import { CounterBand } from "@/components/CounterBand";
import { BackTop } from "@/components/BackTop";
import { Icon } from "@/components/Icon";
import { ICONS, type IconName } from "@/components/icons-data";
import { NewsSlider } from "@/components/NewsSlider";
import { EagerSection } from "@/components/EagerSection";
import { OdccStorySection } from "@/components/OdccStorySection";
import {
  getAnnouncements,
  getCounters,
  getEvents,
  getHeroSlides,
  getManagerNoteData,
  getPageHeaders,
  getStoryBranches,
  getSystems,
  getValueCards,
  getWorkCards,
} from "@/lib/api";
import { formatJalali } from "@/lib/jalali";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [
    latestNews,
    announcements,
    slides,
    systems,
    workCards,
    valueCards,
    counters,
    storyBranches,
    headers,
    managerNote,
  ] = await Promise.all([
    getEvents(),
    getAnnouncements(),
    getHeroSlides(),
    getSystems(),
    getWorkCards(),
    getValueCards(),
    getCounters(),
    getStoryBranches(),
    getPageHeaders(),
    getManagerNoteData(),
  ]);

  return (
    <PageShell
      stretch
      minH
      wrapperClass="w-full flex flex-col items-stretch min-h-dvh"
    >
      <HeroSlider slides={slides} />

      <ScalesWithImageDemo note={managerNote.note} />

      <section
        className="kprc-news-showcase"
        id="row-news-showcase"
        aria-label={headers.homeNewsTitle}
      >
        <div className="kprc-news-head">
          <div className="kprc-news-head-copy">
            <div className="kprc-news-kicker-row">
              <span className="kprc-news-dot" aria-hidden="true" />
              <span className="kprc-news-rule" aria-hidden="true" />
              <span className="kprc-news-kicker" lang="en">
                {headers.homeNewsEn}
              </span>
            </div>
            <h2 className="kprc-news-heading">{headers.homeNewsTitle}</h2>
          </div>
          <Link
            className="kprc-news-archive"
            href="/events"
            title="آرشیو اخبار"
          >
            آرشیو کامل اخبار
            <Icon name="chevronLeft" className="w-4 h-4" />
          </Link>
        </div>

        <NewsSlider items={latestNews} />
      </section>

      <section
        className="kprc-ann-band"
        id="row-announcements"
        aria-label={headers.homeAnnTitle}
      >
        <div className="kprc-ann-shell">
          <div className="kprc-ann-panel w-full bg-white rounded-3xl shadow-xl p-6 <md:p-4 flex flex-col gap-4">
            <div className="kprc-ann-head flex flex-col gap-1 w-full">
              <span className="kprc-title-en" lang="en">
                {headers.homeAnnEn}
              </span>
              <h3 className="text-6 <md:text-5 font-extrabold text-primary-400">
                {headers.homeAnnTitle}
              </h3>
            </div>

            <ul className="kprc-ann-list list-none p-0 w-full">
              {announcements.map((a) => (
                <li key={a.id}>
                  <Link
                    href={`/events/${a.eventId}`}
                    className="kprc-ann-row flex gap-5 items-center px-4 py-2 <md:px-2 rounded-2xl transition-colors duration-300"
                  >
                    <span className="kprc-ann-date shrink-0 bg-primary-500/10 text-primary-400 rounded-full px-4 py-2 text-xs font-bold leading-6">
                      {formatJalali(a.date)}
                    </span>
                    <span className="kprc-ann-title text-4 font-bold leading-7 text-black-500">
                      {a.title}
                    </span>
                    <Icon
                      name="chevronLeft"
                      className="kprc-ann-arrow w-6 h-6 shrink-0 text-primary-200"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <EagerSection systems={systems} />
      <OdccStorySection branches={storyBranches} />

      <div className="is-section is-box layout-no-mt" id="row-4box">
        <div className="is-fixed-element" style={{ left: "8%", top: "5%" }} aria-hidden="true">
          <svg viewBox="0 0 1453 240" role="img">
            <text x="726.5" y="120" textAnchor="middle" dominantBaseline="middle">
              Our People
            </text>
          </svg>
        </div>
        <div className="is-boxes">
          <div className="is-container layout-container">
            <div className="row align-items-center row-box4">
              {workCards.map((card, i) => {
                const iconName: IconName =
                  card.icon in ICONS ? (card.icon as IconName) : "clipboardCheck";
                return (
                  <div
                    className={i % 2 === 1 ? "col-md-6 col-lg-3 lifted" : "col-md-6 col-lg-3"}
                    key={card.id}
                  >
                    <div className="icon-box10 edit-box">
                      <div className="icon">
                        <Icon name={iconName} className="icon text-4xl" />
                      </div>
                      <h4 className="title">{card.title}</h4>
                      <p className="info">{card.info}</p>
                      <div className="ttm-box-image">
                        <div className="process-num">
                          <span className="number">{card.num}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <CounterBand items={counters} />

      <div className="is-section is-box kprc-value-section">
        <svg
          className="svg__Title"
          viewBox="0 0 1453 240"
          role="img"
          aria-label="KPRC"
        >
          <text
            x="726.5"
            y="120"
            textAnchor="middle"
            dominantBaseline="middle"
            style={{ fontSize: "173px", fontWeight: 600 }}
          >
            KPRC
          </text>
        </svg>
        <div className="row col-no-padding">
          {valueCards.map((card) => (
            <div className="col-md-6 col-lg-3" key={card.id}>
              <div className="img-box08">
                <div className="pic">
                  <img alt={card.title} src={card.image} loading="lazy" />
                </div>
                <div className="content">
                  <h6 className="title">{card.title}</h6>
                  <div className="info-box">
                    <p>{card.text}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <BackTop />
    </PageShell>
  );
}
