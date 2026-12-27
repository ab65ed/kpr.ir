import { PageShell } from "@/components/PageShell";
import { PageHero } from "@/components/PageHero";
import { getIntroduceData, getPageHeaders } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function IntroducePage() {
  const [{ overview, phases, milestones, identity }, headers] = await Promise.all([
    getIntroduceData(),
    getPageHeaders(),
  ]);
  const h = headers.introduce;
  const ov = overview ?? {
    heroImage: "/images/introduce-banner.jpg",
    aboutImage: "/images/introduce-about.png",
    locationTitle: "",
    locationSub: "",
    subtitle: "",
    lead: "",
    paragraphs: [],
    feedstockStat: "",
    feedstockUnit: "",
    feedstockText: "",
    exportText: "",
    exportImage: "/images/introduce-info.png?v=1",
    valueChainImage: "/images/introduce-chart.fa.png",
    companiesImage: "/images/companies.jpg",
  };

  return (
    <PageShell gap="gap-12" stretch minH breadcrumbs={["درباره ما", "معرفی شرکت"]}>
      <PageHero
        image={h.image || ov.heroImage}
        title={h.title}
        subtitle={h.subtitle}
        en={h.en}
      />

      <div className="kprc-intro-shell">
        <section className="kprc-intro-overview" aria-label="معرفی پتروپالایش کنگان">
          <div className="kprc-intro-overview-copy">
            <div className="kprc-intro-sec-head">
              <span className="kprc-title-en">About KPRC</span>
              <div className="kprc-display">
                <span className="kprc-display-sub">{ov.subtitle}</span>
                <h2 className="kprc-display-title">
                  پتروپالایش <em>کنگان</em>
                </h2>
              </div>
            </div>

            <p className="kprc-intro-lead-p">{ov.lead}</p>
            {ov.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <div className="kprc-intro-media-box">
            <img alt="مجتمع پتروپالایش کنگان" className="kprc-intro-media-img" src={ov.aboutImage} />
            <div className="kprc-intro-loc-pill">
              <strong>{ov.locationTitle}</strong>
              <span>{ov.locationSub}</span>
            </div>
          </div>
        </section>

        <section
          className="kprc-intro-callout-photo kprc-intro-feedstock"
          aria-label="ظرفیت خوراک فاز ۱۲ پارس جنوبی"
        >
          <svg className="kprc-intro-feedstock-schematic" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
            <g stroke="rgba(255,255,255,0.10)" strokeWidth="1">
              <path d="M0 80H1200M0 160H1200M0 240H1200M150 0V320M300 0V320M450 0V320M600 0V320" />
            </g>
            <circle cx="210" cy="160" r="96" stroke="rgba(110,231,183,0.35)" strokeWidth="1" />
            <circle cx="210" cy="160" r="64" stroke="rgba(110,231,183,0.22)" strokeWidth="1" />
            <path d="M210 64V256M114 160H306" stroke="rgba(110,231,183,0.22)" strokeWidth="1" />
          </svg>
          <div className="kprc-intro-feedstock-copy">
            <span className="kprc-title-en kprc-title-en--light">PHASE 12 · SOUTH PARS</span>
            <h3>ظرفیت خوراک فاز ۱۲ پارس جنوبی</h3>
            <p>{ov.feedstockText}</p>
          </div>
          <div className="kprc-intro-feedstock-stat">
            <strong>{ov.feedstockStat}</strong>
            <span>{ov.feedstockUnit}</span>
          </div>
        </section>

        <section className="flex flex-col gap-6" aria-label="فازهای توسعه">
          <div className="kprc-intro-sec-head">
            <span className="kprc-title-en">Development Phases</span>
            <h3 className="kprc-intro-sec-title">فازهای توسعه پتروپالایش کنگان</h3>
          </div>

          <div className="kprc-intro-phases">
            {phases.map((phase) => (
              <article key={phase.num} className="kprc-intro-phase-card">
                <div className="kprc-intro-phase-media">
                  <img alt={phase.title} src={phase.image} loading="lazy" />
                  <span className="kprc-intro-phase-pill">
                    <i aria-hidden="true" />
                    {phase.title}
                  </span>
                </div>
                <div className="kprc-intro-phase-body">
                  <div className="kprc-cert-meta">
                    <span className="kprc-cert-index">{phase.num}</span>
                    <span className="kprc-cert-rule" aria-hidden="true" />
                    <span className="kprc-cert-recipient">{phase.title}</span>
                  </div>
                  <h4>{phase.badge}</h4>
                  <p>{phase.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-6" aria-label="مسیر پروژه">
          <div className="kprc-intro-sec-head">
            <span className="kprc-title-en">Milestones</span>
            <h3 className="kprc-intro-sec-title">مسیر پروژه</h3>
          </div>

          <div className="kprc-intro-roadmap">
            {milestones.map((item, idx) => (
              <article key={item.title} className="kprc-intro-milestone">
                <div className="kprc-intro-milestone-top">
                  <span className="kprc-cert-index">{String(idx + 1).padStart(2, "0")}</span>
                  <span className="kprc-intro-milestone-date">{item.date}</span>
                </div>
                <h4>{item.title}</h4>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="kprc-intro-export-banner kprc-intro-export shadow-xl"
          aria-label="ظرفیت صادراتی و توسعه اقتصادی"
        >
          <svg className="kprc-intro-export-schematic" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="kprc-export-route" x1="120" y1="0" x2="600" y2="0" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFFFFF" stopOpacity="0.9" />
                <stop offset="0.55" stopColor="#6EE7B7" stopOpacity="0.75" />
                <stop offset="1" stopColor="#6EE7B7" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g stroke="rgba(255,255,255,0.10)" strokeWidth="1">
              <path d="M0 85H1200M0 170H1200M0 255H1200M200 0V340M400 0V340M600 0V340M800 0V340M1000 0V340" />
            </g>
            <path d="M560 300C440 300 360 150 220 150H120" stroke="url(#kprc-export-route)" strokeWidth="2" />
            <circle cx="220" cy="150" r="5" fill="#6EE7B7" />
            <circle cx="120" cy="150" r="5" fill="#FFFFFF" />
            <path d="M138 142L120 150L138 158" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="kprc-intro-export-copy">
            <span className="kprc-title-en kprc-title-en--light">
              EXPORT &amp; ECONOMIC IMPACT
            </span>
            <h3>ظرفیت صادراتی و توسعه اقتصادی</h3>
            <p>{ov.exportText}</p>
          </div>
        </section>

        <section className="kprc-intro-exhibit" aria-label="نمودار زنجیره ارزش">
          <div className="kprc-intro-sec-head">
            <span className="kprc-title-en">VALUE CHAIN ARCHITECTURE</span>
            <h3 className="kprc-intro-sec-title">نمودار زنجیره ارزش پتروپالایش کنگان</h3>
          </div>
          <div className="kprc-intro-exhibit-frame">
            <img alt="نمودار زنجیره ارزش" src={ov.valueChainImage} loading="lazy" />
          </div>
        </section>

        <section className="kprc-intro-exhibit" aria-label="شرکت‌های همکار">
          <div className="kprc-intro-sec-head">
            <span className="kprc-title-en">GROUP &amp; PARTNERS</span>
            <h3 className="kprc-intro-sec-title">شرکت‌های همکار و مجموعه</h3>
          </div>
          <div className="kprc-intro-exhibit-frame">
            <img alt="شرکت‌های همکار" src={ov.companiesImage} loading="lazy" />
          </div>
        </section>

        <section
          className="kprc-intro-dossier"
          aria-label="اطلاعات شناسنامه‌ای مجتمع پتروپالایش کنگان"
        >
          <aside className="kprc-intro-dossier-side">
            <div>
              <span className="kprc-title-en kprc-title-en--light">
                CORPORATE IDENTITY
              </span>
              <h3>اطلاعات شناسنامه‌ای مجتمع پتروپالایش کنگان</h3>
              <p>
                مشخصات رسمی طرح بازیابی اتان، ساختار تأمین یوتیلیتی و ترکیب سهامداران مجتمع پتروپالایش کنگان.
              </p>
            </div>
            <div className="kprc-ceo-crest" style={{ background: "rgba(8,24,16,0.52)", borderColor: "rgba(110,231,183,0.22)" }} aria-hidden="true">
              <img src="/images/logo.png" alt="" />
              <div className="kprc-ceo-crest-text">
                <strong style={{ color: "#ffffff" }}>پتروپالایش کنگان</strong>
                <span style={{ color: "var(--kprc-secondary-light)" }}>KPRC · CORPORATE PROFILE</span>
              </div>
            </div>
          </aside>

          <div className="kprc-intro-dossier-body">
            {identity.map((row) => (
              <div key={row.label} className="kprc-intro-dossier-row">
                <span className="kprc-intro-dossier-label">{row.label}</span>
                <div className="kprc-intro-dossier-vals">
                  {row.values.map((value) => (
                    <p key={value} className="kprc-intro-dossier-val">{value}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
